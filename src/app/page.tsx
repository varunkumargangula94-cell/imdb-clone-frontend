import React from "react";
import Link from "next/link";
import { Award, Clock, Star, TrendingUp, Users } from "lucide-react";
import { Hero } from "@/components/home/Hero";
import { MovieCarousel } from "@/components/movies/MovieCarousel";
import { SEED_MOVIES, SEED_ACTORS } from "@/lib/data/seed";

export const revalidate = 60;

export default function HomePage() {
  const trendingMovies = SEED_MOVIES.filter((m) => m.trending).slice(0, 6);
  const upcomingMovies = SEED_MOVIES.filter((m) => m.comingSoon || m.year >= 2024);

  return (
    <div>
      <Hero />
      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {[
            {
              icon: TrendingUp,
              label: "Trending",
              path: "/movies?sort=trending",
              color: "bg-yellow-500 text-black",
            },
            {
              icon: Star,
              label: "Top Rated",
              path: "/top-rated",
              color: "bg-purple-600 text-white",
            },
            {
              icon: Clock,
              label: "Coming Soon",
              path: "/coming-soon",
              color: "bg-blue-600 text-white",
            },
            {
              icon: Award,
              label: "Featured Actor",
              path: "/actor/1",
              color: "bg-rose-600 text-white",
            },
          ].map((category) => (
            <Link
              key={category.label}
              href={category.path}
              className={`${category.color} p-4 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-opacity font-semibold`}
            >
              <category.icon className="w-5 h-5" />
              <span>{category.label}</span>
            </Link>
          ))}
        </div>

        <section className="mb-12">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-[var(--accent)]" />
              Trending Now
            </h2>
            <Link
              href="/movies?sort=trending"
              className="text-[var(--accent)] hover:underline font-medium"
            >
              View All
            </Link>
          </div>
          <MovieCarousel movies={trendingMovies} />
        </section>

        <section className="mb-12">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Clock className="w-6 h-6 text-[var(--accent)]" />
              New & Coming Soon
            </h2>
            <Link
              href="/coming-soon"
              className="text-[var(--accent)] hover:underline font-medium"
            >
              View All
            </Link>
          </div>
          <MovieCarousel movies={upcomingMovies} />
        </section>

        <section>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Users className="w-6 h-6 text-[var(--accent)]" />
              Spotlight Actors
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SEED_ACTORS.map((actor) => (
              <Link
                key={actor.id}
                href={`/actor/${actor.id}`}
                className="flex items-center gap-4 p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors"
              >
                <img
                  src={actor.image}
                  alt={actor.name}
                  loading="lazy"
                  className="w-16 h-16 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="font-semibold truncate">{actor.name}</h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {actor.stats.moviesCount} credits • ★ {actor.stats.avgRating}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
