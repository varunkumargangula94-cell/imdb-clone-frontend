import React from "react";
import { Clock } from "lucide-react";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";
import { MovieCard } from "@/components/movies/MovieCard";

export const revalidate = 60;

export default async function ComingSoonPage() {
  const page = await unifiedMovieProvider.fetchCatalog({
    sort: "coming-soon",
    limit: 12,
  });

  return (
    <main className="container mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Clock className="w-7 h-7 text-[var(--accent)]" />
        <h1 className="text-3xl font-bold">New & Coming Soon</h1>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {page.items.map((movie) => (
          <MovieCard
            key={movie.id}
            id={movie.id}
            title={movie.title}
            rating={movie.rating}
            image={movie.image}
            year={movie.year}
            genre={movie.genre}
          />
        ))}
      </div>
    </main>
  );
}
