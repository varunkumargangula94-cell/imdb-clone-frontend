import React, { Suspense } from "react";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";
import { CatalogExplorer } from "@/components/movies/CatalogExplorer";

export const dynamic = "force-dynamic";

async function CatalogContent({
  sort,
  search,
}: {
  sort: "trending" | "top-rated" | "coming-soon" | "year";
  search: string;
}) {
  const initialPage = await unifiedMovieProvider.fetchCatalog({
    limit: 6,
    sort,
    search,
  });

  return (
    <CatalogExplorer
      initialPage={initialPage}
      initialSort={sort}
      initialSearch={search}
    />
  );
}

export default async function MoviesPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; search?: string }>;
}) {
  const sp = await searchParams;
  const sort = (sp.sort || "trending") as
    | "trending"
    | "top-rated"
    | "coming-soon"
    | "year";
  const search = sp.search || "";

  return (
    <main className="container mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          {search ? `Search Results for "${search}"` : "Movies Catalog"}
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Powered by TMDb/OMDb provider abstraction, TanStack Query cursor pagination, token-bucket rate limiting, and tag-based server caching.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-96 rounded-xl bg-[var(--bg-secondary)] animate-pulse"
              />
            ))}
          </div>
        }
      >
        <CatalogContent sort={sort} search={search} />
      </Suspense>
    </main>
  );
}
