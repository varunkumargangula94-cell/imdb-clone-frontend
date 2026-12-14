import { NextResponse, type NextRequest } from "next/server";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const cursor = sp.get("cursor");
  const limit = Number(sp.get("limit") || "6");
  const sort = (sp.get("sort") || "trending") as
    | "trending"
    | "top-rated"
    | "coming-soon"
    | "year";
  const genre = sp.get("genre");
  const search = sp.get("search");
  const since = sp.get("since") ? Number(sp.get("since")) : null;
  const simulateFault = sp.get("fault") as "429" | "500" | null;

  const page = await unifiedMovieProvider.fetchCatalog({
    cursor,
    limit,
    sort,
    genre,
    search,
    since,
    simulateFault,
  });

  return NextResponse.json(page, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=180",
      "X-Catalog-Provider": page.provider,
      "X-Cache-Source": page.cacheSource,
    },
  });
}
