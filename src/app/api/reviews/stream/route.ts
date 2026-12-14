import { type NextRequest } from "next/server";
import {
  getEventsSince,
  subscribeReviewStream,
  type ReviewStreamEvent,
} from "@/lib/data/store";

export const dynamic = "force-dynamic";

const MAX_BUFFERED_EVENTS = 25;

/**
 * SSE stream for live review updates with bounded backpressure queue and batching.
 */
export async function GET(request: NextRequest) {
  const movieId = Number(request.nextUrl.searchParams.get("movieId") || "1");
  const lastEventId = request.headers.get("last-event-id");
  const encoder = new TextEncoder();

  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      let buffer: ReviewStreamEvent[] = [];
      let flushTimer: ReturnType<typeof setTimeout> | null = null;
      let closed = false;

      const sendChunk = (payload: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(payload));
        } catch {
          closed = true;
        }
      };

      const flush = () => {
        flushTimer = null;
        if (buffer.length === 0 || closed) return;
        // Coalesce batch into one frame to respect consumer backpressure
        const batch = buffer.splice(0, buffer.length);
        const last = batch[batch.length - 1];
        sendChunk(
          `id: ${last.id}\nevent: batch\ndata: ${JSON.stringify(batch)}\n\n`
        );
      };

      const enqueueEvent = (event: ReviewStreamEvent) => {
        if (closed) return;
        if (buffer.length >= MAX_BUFFERED_EVENTS) {
          // Drop oldest stale event under backpressure while preserving latest state
          buffer.shift();
        }
        buffer.push(event);
        if (!flushTimer) {
          flushTimer = setTimeout(flush, 120);
        }
      };

      // Replay missed events if client reconnected with Last-Event-ID
      const missed = getEventsSince(movieId, lastEventId);
      for (const evt of missed) {
        enqueueEvent(evt);
      }

      sendChunk(`event: ready\ndata: ${JSON.stringify({ movieId })}\n\n`);

      const unsub = subscribeReviewStream(movieId, enqueueEvent);
      const heartbeat = setInterval(() => {
        sendChunk(`: heartbeat ${Date.now()}\n\n`);
      }, 15_000);

      cleanup = () => {
        closed = true;
        unsub();
        clearInterval(heartbeat);
        if (flushTimer) clearTimeout(flushTimer);
      };

      request.signal.addEventListener("abort", () => {
        cleanup?.();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
