"use client";

import {
  WatchlistItemSchema,
  type WatchlistItem,
} from "@/lib/watchlist/schema";
import {
  incrementClock,
  resolveWatchlistConflict,
} from "@/lib/watchlist/vector-clock";
import { z } from "zod";

const LS_KEY = "moviedb_watchlist_items_v1";
const LS_QUEUE_KEY = "moviedb_watchlist_queue_v1";
const LS_DEVICE_KEY = "moviedb_device_id_v1";
const IDB_NAME = "moviedb-offline-db";
const IDB_VERSION = 1;
const STORE_ITEMS = "watchlist_items";
const STORE_QUEUE = "watchlist_queue";
const CHANNEL_NAME = "moviedb-watchlist";

const WatchlistArraySchema = z.array(WatchlistItemSchema);

export interface SyncStatus {
  pendingCount: number;
  lastSyncedAt: number | null;
  conflictsResolved: number;
  lastError: string | null;
  isOffline: boolean;
}

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server";
  const existing = window.sessionStorage.getItem(LS_DEVICE_KEY);
  if (existing) return existing;
  // Use per-tab sessionStorage deviceId so simultaneous edits across 2 tabs get distinct causal clocks!
  const id = `dev-${Math.random().toString(36).slice(2, 10)}`;
  window.sessionStorage.setItem(LS_DEVICE_KEY, id);
  return id;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_ITEMS)) {
          db.createObjectStore(STORE_ITEMS, { keyPath: "movieId" });
        }
        if (!db.objectStoreNames.contains(STORE_QUEUE)) {
          db.createObjectStore(STORE_QUEUE, { keyPath: "movieId" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbReadAll(storeName: string): Promise<WatchlistItem[]> {
  const db = await openDatabase();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => {
        const parsed = WatchlistArraySchema.safeParse(req.result);
        resolve(parsed.success ? parsed.data : []);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function idbReplaceAll(
  storeName: string,
  items: WatchlistItem[]
): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export class WatchlistRepository {
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<(items: WatchlistItem[], status: SyncStatus) => void>();
  private status: SyncStatus = {
    pendingCount: 0,
    lastSyncedAt: null,
    conflictsResolved: 0,
    lastError: null,
    isOffline: typeof navigator !== "undefined" ? !navigator.onLine : false,
  };

  constructor() {
    if (typeof window !== "undefined") {
      if ("BroadcastChannel" in window) {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (event) => {
          if (event.data?.type === "watchlist-updated") {
            void this.mergeIncomingItems(event.data.items as WatchlistItem[], false);
          }
        };
      }
      window.addEventListener("online", () => {
        this.status.isOffline = false;
        void this.syncWithServer();
      });
      window.addEventListener("offline", () => {
        this.status.isOffline = true;
        this.notify();
      });
    }
  }

  subscribe(
    cb: (items: WatchlistItem[], status: SyncStatus) => void
  ): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify(): void {
    const items = this.readLocalStorageItems();
    const queue = this.readQueue();
    this.status.pendingCount = queue.length;
    for (const cb of this.listeners) {
      cb(items, { ...this.status });
    }
  }

  readLocalStorageItems(): WatchlistItem[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(LS_KEY);
      if (!raw) return [];
      const parsed = WatchlistArraySchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : [];
    } catch {
      return [];
    }
  }

  private writeLocalStorageItems(items: WatchlistItem[]): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(LS_KEY, JSON.stringify(items));
    void idbReplaceAll(STORE_ITEMS, items);
  }

  private readQueue(): WatchlistItem[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(LS_QUEUE_KEY);
      if (!raw) return [];
      const parsed = WatchlistArraySchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : [];
    } catch {
      return [];
    }
  }

  private writeQueue(queue: WatchlistItem[]): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(LS_QUEUE_KEY, JSON.stringify(queue));
    this.status.pendingCount = queue.length;
    void idbReplaceAll(STORE_QUEUE, queue);
  }

  async hydrate(): Promise<{ items: WatchlistItem[]; status: SyncStatus }> {
    const lsItems = this.readLocalStorageItems();
    const idbItems = await idbReadAll(STORE_ITEMS);
    if (idbItems.length > 0) {
      await this.mergeIncomingItems(idbItems, false);
    } else if (lsItems.length > 0) {
      await idbReplaceAll(STORE_ITEMS, lsItems);
    }

    const idbQueue = await idbReadAll(STORE_QUEUE);
    if (idbQueue.length > 0 && this.readQueue().length === 0) {
      this.writeQueue(idbQueue);
    }

    if (typeof navigator !== "undefined" && navigator.onLine) {
      await this.syncWithServer();
    } else {
      this.notify();
    }

    return {
      items: this.readLocalStorageItems(),
      status: { ...this.status },
    };
  }

  async mergeIncomingItems(
    incoming: WatchlistItem[],
    broadcast = false
  ): Promise<WatchlistItem[]> {
    const current = this.readLocalStorageItems();
    const byId = new Map<number, WatchlistItem>(
      current.map((item) => [item.movieId, item])
    );
    let conflicts = 0;

    for (const candidate of incoming) {
      const valid = WatchlistItemSchema.safeParse(candidate);
      if (!valid.success) continue;
      const existing = byId.get(valid.data.movieId);
      if (!existing) {
        byId.set(valid.data.movieId, valid.data);
      } else {
        const res = resolveWatchlistConflict(existing, valid.data);
        if (res.conflictDetected) conflicts += 1;
        byId.set(valid.data.movieId, res.winner);
      }
    }

    if (conflicts > 0) {
      this.status.conflictsResolved += conflicts;
    }

    const next = Array.from(byId.values()).sort((a, b) => b.updatedAt - a.updatedAt);
    this.writeLocalStorageItems(next);
    if (broadcast && this.channel) {
      this.channel.postMessage({ type: "watchlist-updated", items: next });
    }
    this.notify();
    return next;
  }

  async toggleItem(
    movie: {
      id: number;
      title: string;
      image: string;
      rating: number;
      year: number;
      genre?: string[];
    },
    options: { simulateFailure?: boolean; priority?: "low" | "normal" | "high" } = {}
  ): Promise<{
    added: boolean;
    rolledBack: boolean;
    item: WatchlistItem;
    error?: string;
  }> {
    const deviceId = getOrCreateDeviceId();
    const snapshot = this.readLocalStorageItems();
    const existing = snapshot.find((i) => i.movieId === movie.id);
    const nextDeleted = existing ? !existing.deleted : false;

    const updatedItem: WatchlistItem = WatchlistItemSchema.parse({
      movieId: movie.id,
      title: movie.title,
      image: movie.image,
      rating: movie.rating,
      year: movie.year,
      genre: movie.genre ?? [],
      note: existing?.note,
      priority: options.priority ?? existing?.priority ?? "normal",
      deleted: nextDeleted,
      updatedAt: Date.now(),
      deviceId,
      vectorClock: incrementClock(existing?.vectorClock ?? {}, deviceId),
    });

    // Optimistic local write + BroadcastChannel emit
    await this.mergeIncomingItems([updatedItem], true);

    const queue = this.readQueue().filter((q) => q.movieId !== updatedItem.movieId);
    queue.push(updatedItem);
    this.writeQueue(queue);

    // Offline -> enqueue for Service Worker Background Sync without rolling back
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.status.isOffline = true;
      this.status.lastError = "Offline — queued for background sync";
      this.notify();
      await this.registerBackgroundSync();
      return {
        added: !nextDeleted,
        rolledBack: false,
        item: updatedItem,
      };
    }

    try {
      const res = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId,
          simulateFailure: options.simulateFailure,
          items: [updatedItem],
        }),
      });

      if (!res.ok) {
        throw new Error(`Sync rejected (${res.status})`);
      }

      const data = (await res.json()) as {
        items: WatchlistItem[];
        conflictsResolved: number;
      };
      this.status.lastError = null;
      this.status.lastSyncedAt = Date.now();
      if (data.conflictsResolved > 0) {
        this.status.conflictsResolved += data.conflictsResolved;
      }
      this.writeQueue(
        this.readQueue().filter((q) => q.movieId !== updatedItem.movieId)
      );
      await this.mergeIncomingItems(data.items, true);
      return {
        added: !nextDeleted,
        rolledBack: false,
        item: updatedItem,
      };
    } catch (err) {
      // Server rejected explicitly (e.g. 500/422) -> rollback optimistic mutation!
      if (options.simulateFailure || (err instanceof Error && err.message.includes("Sync rejected"))) {
        this.writeLocalStorageItems(snapshot);
        this.writeQueue(
          this.readQueue().filter((q) => q.movieId !== updatedItem.movieId)
        );
        if (this.channel) {
          this.channel.postMessage({ type: "watchlist-updated", items: snapshot });
        }
        this.status.lastError =
          err instanceof Error ? err.message : "Sync failed; rolled back";
        this.notify();
        return {
          added: existing ? !existing.deleted : false,
          rolledBack: true,
          item: updatedItem,
          error: this.status.lastError,
        };
      }

      // Network drop -> keep optimistic state and register Background Sync
      this.status.lastError = "Network unavailable — queued for background sync";
      this.notify();
      await this.registerBackgroundSync();
      return {
        added: !nextDeleted,
        rolledBack: false,
        item: updatedItem,
      };
    }
  }

  async updateMetadata(
    movieId: number,
    patch: { note?: string; priority?: "low" | "normal" | "high" }
  ): Promise<void> {
    const deviceId = getOrCreateDeviceId();
    const items = this.readLocalStorageItems();
    const existing = items.find((i) => i.movieId === movieId);
    if (!existing) return;

    const updated: WatchlistItem = WatchlistItemSchema.parse({
      ...existing,
      ...patch,
      updatedAt: Date.now(),
      deviceId,
      vectorClock: incrementClock(existing.vectorClock, deviceId),
    });

    await this.mergeIncomingItems([updated], true);
    const queue = this.readQueue().filter((q) => q.movieId !== movieId);
    queue.push(updated);
    this.writeQueue(queue);
    if (typeof navigator !== "undefined" && navigator.onLine) {
      await this.syncWithServer();
    } else {
      await this.registerBackgroundSync();
    }
  }

  async syncWithServer(): Promise<void> {
    if (typeof window === "undefined") return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.status.isOffline = true;
      this.notify();
      return;
    }

    const deviceId = getOrCreateDeviceId();
    const queue = this.readQueue();

    try {
      const res =
        queue.length > 0
          ? await fetch("/api/watchlist", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ deviceId, items: queue }),
            })
          : await fetch("/api/watchlist", { cache: "no-store" });

      if (!res.ok) return;
      const data = (await res.json()) as {
        items: WatchlistItem[];
        conflictsResolved?: number;
      };
      this.writeQueue([]);
      this.status.lastSyncedAt = Date.now();
      this.status.lastError = null;
      if (data.conflictsResolved) {
        this.status.conflictsResolved += data.conflictsResolved;
      }
      await this.mergeIncomingItems(data.items, true);
    } catch {
      await this.registerBackgroundSync();
    }
  }

  private async registerBackgroundSync(): Promise<void> {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const syncReg = reg as ServiceWorkerRegistration & {
        sync?: { register: (tag: string) => Promise<void> };
      };
      if (syncReg.sync) {
        await syncReg.sync.register("watchlist-sync");
      }
    } catch {
      // Fallback online listener handles browsers without Background Sync API
    }
  }
}

let singleton: WatchlistRepository | null = null;
export function getWatchlistRepository(): WatchlistRepository {
  if (!singleton) {
    singleton = new WatchlistRepository();
  }
  return singleton;
}
