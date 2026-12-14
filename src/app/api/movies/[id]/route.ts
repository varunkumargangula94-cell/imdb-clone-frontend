import { NextResponse, type NextRequest } from "next/server";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const movieId = Number(id);
  if (!Number.isFinite(movieId) || movieId <= 0) {
    return NextResponse.json({ error: "Invalid movie ID" }, { status: 400 });
  }

  const simulateFault = request.nextUrl.searchParams.get("fault") === "1";
  const result = await unifiedMovieProvider.fetchMovieById(movieId, {
    simulateFault,
  });

  if (!result.movie) {
    return NextResponse.json({ error: "Movie not found" }, { status: 404 });
  }

  const ifNoneMatch = request.headers.get("if-none-match");
  if (ifNoneMatch && ifNoneMatch === result.etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: result.etag,
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      },
    });
  }

  return NextResponse.json(result, {
    headers: {
      ETag: result.etag,
      "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      "X-Degraded-Mode": result.degraded ? "static-placeholder" : "normal",
    },
  });
}
