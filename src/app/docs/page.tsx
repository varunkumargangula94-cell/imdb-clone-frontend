import React from "react";
import { RouteThemeOverride } from "@/components/theme/RouteThemeOverride";

export default function DocsPage() {
  return (
    <main className="container mx-auto px-4 py-10 max-w-4xl space-y-8">
      {/* Per-Route Theme API Override: Docs always render in Light mode */}
      <RouteThemeOverride theme="light" />

      <div className="p-6 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-3">
        <span className="inline-block text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)]">
          Route Theme Override: Light Mode
        </span>
        <h1 className="text-3xl font-bold">MovieDB Architecture & Theme API Docs</h1>
        <p className="text-[var(--text-secondary)]">
          This route uses <code>&lt;RouteThemeOverride theme=&quot;light&quot; /&gt;</code> and server-side pathname detection in <code>app/layout.tsx</code> to guarantee zero flash and zero CLS, while movie detail routes enforce dark cinema mode.
        </p>
      </div>

      <section className="grid sm:grid-cols-2 gap-4">
        {[
          {
            title: "1. Actor Profile (/actor/[id])",
            desc: "Next.js App Router ISR + on-demand /api/revalidate, Edge signed image optimization, virtualized Filmography Explorer, parallel route slots (@awards, @social, @similar), JSON-LD Person schema, and 5-locale i18n.",
          },
          {
            title: "2. Conflict-Resilient Watchlist (/watchlist)",
            desc: "LocalStorage + IndexedDB offline cache, Service Worker Background Sync, BroadcastChannel cross-tab sync, Zod repository, optimistic rollback, and Vector-Clock / LWW conflict resolution.",
          },
          {
            title: "3. Movie Details (/movie/[id])",
            desc: "RSC + Suspense streaming, Framer Motion swipe/autoplay carousel with roving tabindex & focus-trapped lightbox, request coalescing + ETag 304, circuit breaker + backoff, keyed adjacent preloading, and 3P media CSP.",
          },
          {
            title: "4. Full Review System",
            desc: "Authenticated CRUD, IndexedDB draft autosave, Zod client/server validation, Wilson score & controversial sorts, SSE live stream with backpressure batching, idempotency keys, diff-based edit history, and soft-delete undo.",
          },
          {
            title: "5. Catalog Abstraction & Telemetry",
            desc: "TMDb/OMDb/Mock provider behind token-bucket rate limiter, retry with jitter, circuit breaker, Upstash/Next tagged cache, TanStack Query cursor pagination, Web Vitals & live traces.",
          },
          {
            title: "6. Persistent Theming & Nonce CSP",
            desc: "Dark, High-Contrast, Auto, and Light modes stored in cookie + localStorage + per-user DB preferences, lazy-loaded high-contrast chunk, Framer Motion reduced-motion-aware transitions, and per-request nonce CSP.",
          },
        ].map((card) => (
          <div
            key={card.title}
            className="p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-2"
          >
            <h2 className="font-bold text-lg">{card.title}</h2>
            <p className="text-sm text-[var(--text-secondary)]">{card.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
