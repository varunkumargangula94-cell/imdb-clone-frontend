const DB_NAME = "moviedb-offline-db";
const STORE_QUEUE = "watchlist_queue";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function readPendingWatchlistFromIdb() {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_QUEUE)) {
          resolve([]);
          return;
        }
        const tx = db.transaction(STORE_QUEUE, "readonly");
        const getAll = tx.objectStore(STORE_QUEUE).getAll();
        getAll.onsuccess = () => resolve(getAll.result || []);
        getAll.onerror = () => resolve([]);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function flushWatchlistQueue() {
  const pending = await readPendingWatchlistFromIdb();
  if (!pending || pending.length === 0) return;

  const res = await fetch("/api/watchlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      deviceId: "service-worker",
      items: pending,
    }),
  });

  if (res.ok) {
    const clients = await self.clients.matchAll({ type: "window" });
    const data = await res.json();
    for (const client of clients) {
      client.postMessage({ type: "sw-watchlist-synced", items: data.items });
    }
  }
}

self.addEventListener("sync", (event) => {
  if (event.tag === "watchlist-sync") {
    event.waitUntil(flushWatchlistQueue());
  }
});
