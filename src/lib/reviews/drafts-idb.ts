"use client";

export interface ReviewDraft {
  movieId: number;
  rating: number;
  title: string;
  body: string;
  spoiler: boolean;
  updatedAt: number;
  pendingSync: boolean;
}

const DB_NAME = "moviedb-review-drafts";
const STORE_NAME = "drafts";

function openDraftsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "movieId" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveReviewDraft(draft: ReviewDraft): Promise<void> {
  const db = await openDraftsDb();
  if (!db) {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(`review-draft-${draft.movieId}`, JSON.stringify(draft));
    }
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(draft);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadReviewDraft(movieId: number): Promise<ReviewDraft | null> {
  const db = await openDraftsDb();
  if (!db) {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(`review-draft-${movieId}`);
      return raw ? (JSON.parse(raw) as ReviewDraft) : null;
    }
    return null;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(movieId);
      req.onsuccess = () => resolve((req.result as ReviewDraft) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteReviewDraft(movieId: number): Promise<void> {
  const db = await openDraftsDb();
  if (!db) {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(`review-draft-${movieId}`);
    }
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(movieId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
