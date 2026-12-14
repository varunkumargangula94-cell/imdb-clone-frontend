import React from "react";
import Link from "next/link";
import { Star, Trophy } from "lucide-react";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";
import { WatchlistToggleButton } from "@/components/watchlist/WatchlistToggleButton";

export const revalidate = 60;

export default async function TopRatedPage() {
  const page = await unifiedMovieProvider.fetchCatalog({
    sort: "top-rated",
    limit: 12,
  });

  return (
    <main className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Trophy className="w-8 h-8 text-[var(--accent)]" />
        <h1 className="text-3xl font-bold">Top Rated Movies</h1>
      </div>

      <div className="space-y-5">
        {page.items.map((movie, index) => (
          <div
            key={movie.id}
            className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden hover:border-[var(--accent)] transition-colors flex flex-col sm:flex-row"
          >
            <div className="sm:w-16 py-2 sm:py-0 bg-[var(--accent)] flex items-center justify-center text-[var(--accent-contrast)] font-bold text-xl shrink-0">
              #{index + 1}
            </div>
            <Link href={`/movie/${movie.id}`} className="sm:w-44 h-48 sm:h-auto shrink-0">
              <img
                src={movie.image}
                alt={movie.title}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </Link>
            <div className="flex-1 p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Link
                    href={`/movie/${movie.id}`}
                    className="text-xl font-semibold hover:text-[var(--accent)]"
                  >
                    {movie.title}
                  </Link>
                  <div className="flex items-center gap-1 bg-[var(--bg-elevated)] px-2.5 py-1 rounded-full text-sm">
                    <Star className="w-4 h-4 text-yellow-500 fill-current" />
                    <span className="font-semibold">{movie.rating}</span>
                  </div>
                </div>
                <p className="text-sm text-[var(--text-muted)] mb-2">
                  {movie.year} • {movie.votes} votes • {movie.director}
                </p>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-2">
                  {movie.description}
                </p>
              </div>
              <div>
                <WatchlistToggleButton
                  compact
                  movie={{
                    id: movie.id,
                    title: movie.title,
                    image: movie.image,
                    rating: movie.rating,
                    year: movie.year,
                    genre: movie.genre,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
