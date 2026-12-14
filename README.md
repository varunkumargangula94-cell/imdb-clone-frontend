# MovieDB — Next.js App Router Cinema Platform

Built directly on top of the `imdb-clone-frontend` training project and upgraded to **Next.js 15 App Router** with TypeScript, Tailwind CSS, Framer Motion, TanStack Query, TanStack Virtual, and Zod.

## Features Implemented

1. **Actor Profile (`/actor/[id]`)**
   - ISR (`revalidate = 120`) + on-demand revalidation (`POST /api/revalidate`)
   - Edge Runtime actor core API (`/api/actors/[id]`) & HMAC-SHA256 signed image optimization (`/api/images/signed`) with priority hints (`fetchPriority="high"`, `<link rel="preload">`)
   - Client **Filmography Explorer** with `@tanstack/react-virtual` virtualization and faceted filters (decade/year, genre, role, sort)
   - Parallel route segments (`@awards`, `@social`, `@similar`)
   - Runtime RBAC policy layer (`src/lib/security/policy.ts`) + Firestore parity rules (`firestore.rules`)
   - `Person` JSON-LD structured data + 5-locale i18n (`en`, `es`, `fr`, `hi`, `ja`)

2. **Conflict-Resilient Watchlist (`/watchlist` & global toggles)**
   - Dual-layer LocalStorage + IndexedDB offline cache (`src/lib/watchlist/repository.ts`)
   - Service Worker Background Sync (`public/sw.js`) + `BroadcastChannel` cross-tab sync
   - Vector-clock & Last-Write-Wins conflict resolution (`src/lib/watchlist/vector-clock.ts`)
   - Typed Zod repository, optimistic updates with server-failure rollback, Framer Motion spring micro-interactions, and `aria-live="polite"` updates

3. **Movie Details (`/movie/[id]`)**
   - RSC server fetches + `<Suspense>` progressive hydration
   - Framer Motion trailer/image carousel with autoplay, swipe drag, lazy-loading, hover prefetch, roving `tabindex`, and focus-trapped lightbox modal
   - Request coalescing cache, HTTP `Cache-Control` + `ETag` (`304 Not Modified`), Circuit Breaker + Exponential Backoff with Jitter, keyed adjacent movie preloading, and 3P media CSP

4. **Full Review System (`/movie/[id]` & `/api/reviews/*`)**
   - Authenticated CRUD with HMAC-signed HTTP-only session cookies (`/api/auth/session`)
   - IndexedDB draft autosave (`src/lib/reviews/drafts-idb.ts`), client/server Zod validation, sliding-window rate limiting (`429`), and `Idempotency-Key` deduplication
   - Wilson score lower bound ranking + `helpful` / `recent` / `controversial` sorts
   - Soft-delete/undo, moderation hooks (profanity filter + abuse flags), word-diff revision history, Framer Motion layout reorder transitions, and SSE live updates with backpressure batching (`/api/reviews/stream`)

5. **TMDb / OMDb Catalog Integration & Telemetry (`/movies`, `/top-rated`, `/coming-soon`, `/telemetry`)**
   - Unified provider abstraction (`src/lib/providers/movie-provider.ts`) supporting TMDb, OMDb, and zero-config persistent Mock API
   - Cursor-based pagination with TanStack Query (`prefetch` on hover, focus/network refetch), token-bucket rate limiter, Upstash Redis / Next.js tagged cache, Error Boundaries with skeletons, and live Web Vitals + trace dashboard (`/telemetry`)

6. **Persistent Theming & Nonce CSP (`/docs` & global)**
   - Modes: `dark`, `high-contrast`, `auto` (`prefers-color-scheme`), and `light`
   - Cookie + LocalStorage + per-user DB preference persistence (`/api/user/preferences`)
   - Server-injected `<html>` class + nonce-protected pre-paint script for zero FOUC / zero CLS
   - Lazy-loaded high-contrast CSS chunk (`public/themes/high-contrast.css`), Framer Motion `MotionConfig reducedMotion="user"`, and per-route Theme API (`<RouteThemeOverride />`)

## Commands

```bash
npm run dev        # Start development server
npm run build      # Production build
npm run start      # Serve production build
npm run typecheck  # TypeScript check
npm test           # Vitest unit & resilience tests
npm run test:e2e   # Playwright E2E + axe-core a11y + CLS tests
```
