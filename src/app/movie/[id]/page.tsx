import React, { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Calendar,
  Clock,
  DollarSign,
  Globe,
  Star,
} from "lucide-react";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";
import { db } from "@/lib/data/store";
import { wilsonScore } from "@/lib/reviews/wilson";
import { RouteThemeOverride } from "@/components/theme/RouteThemeOverride";
import { WatchlistToggleButton } from "@/components/watchlist/WatchlistToggleButton";
import { TrailerMediaCarousel } from "@/components/movies/TrailerMediaCarousel";
import { AdjacentMoviePreloader } from "@/components/movies/AdjacentMoviePreloader";
import { ReviewSystem } from "@/components/reviews/ReviewSystem";

export const dynamic = "force-dynamic";

async function MovieCreditsSection({ movieId }: { movieId: number }) {
  const { movie } = await unifiedMovieProvider.fetchMovieById(movieId);
  if (!movie) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold">Top Cast</h2>
      {movie.cast.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Full cast credits synced via catalog adapter.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {movie.cast.map((actor) => (
            <Link
              key={actor.id}
              href={`/actor/${actor.id}`}
              className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl p-4 hover:border-[var(--accent)] transition-colors flex gap-4"
            >
              <img
                src={actor.image}
                alt={actor.name}
                loading="lazy"
                className="w-20 h-20 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0">
                <h3 className="font-semibold text-base">{actor.name}</h3>
                <p className="text-xs text-[var(--accent)] mb-1">{actor.role}</p>
                <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                  {actor.bio}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

async function MovieReviewsSection({ movieId }: { movieId: number }) {
  const items = db.reviews
    .filter((r) => r.movieId === movieId && r.deletedAt === null)
    .sort(
      (a, b) =>
        wilsonScore(b.helpfulUp, b.helpfulDown) -
          wilsonScore(a.helpfulUp, a.helpfulDown) || b.createdAt - a.createdAt
    );
  const initialPage = items.slice(0, 15);
  return (
    <ReviewSystem
      movieId={movieId}
      initialReviews={initialPage}
      initialTotal={items.length}
    />
  );
}

function SectionSkeleton({ label }: { label: string }) {
  return (
    <div
      aria-busy="true"
      aria-label={`Loading ${label}`}
      className="h-48 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] animate-pulse p-6"
    >
      <div className="h-5 w-40 bg-[var(--bg-elevated)] rounded mb-4" />
      <div className="h-4 w-full bg-[var(--bg-elevated)] rounded mb-2" />
      <div className="h-4 w-2/3 bg-[var(--bg-elevated)] rounded" />
    </div>
  );
}

export default async function MovieDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fault?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const movieId = Number(id) || 1;
  const simulateFault = sp.fault === "1";

  const { movie, adjacent, degraded } = await unifiedMovieProvider.fetchMovieById(
    movieId,
    { simulateFault }
  );

  if (!movie) {
    return <div className="container mx-auto p-8">Movie not found.</div>;
  }

  return (
    <div>
      {/* Route Theme API: Cinema trailer pages always render in dark mode */}
      <RouteThemeOverride theme="dark" />

      {degraded && (
        <div
          role="alert"
          data-testid="circuit-degraded-banner"
          className="bg-amber-950/90 border-b border-amber-700 text-amber-200 px-4 py-2.5 text-xs flex items-center justify-center gap-2"
        >
          <AlertTriangle className="w-4 h-4" />
          <span>
            Upstream API fault detected — Circuit Breaker active, serving static degraded snapshot.
          </span>
        </div>
      )}

      {/* Hero Backdrop */}
      <div className="relative min-h-[68vh] flex items-end">
        <img
          src={movie.backdrop || movie.image}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-primary)] via-[var(--bg-primary)]/75 to-black/30" />

        <div className="relative container mx-auto px-4 py-10">
          <div className="grid md:grid-cols-3 gap-8 items-end">
            <div className="hidden md:block">
              <img
                src={movie.image}
                alt={movie.title}
                fetchPriority="high"
                loading="eager"
                className="rounded-xl shadow-2xl aspect-[2/3] object-cover border border-zinc-800"
              />
            </div>

            <div className="md:col-span-2 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full">
                  <Star className="w-4 h-4 text-yellow-500 fill-current" />
                  <span className="text-yellow-400 font-semibold text-sm">
                    {movie.rating} Rating
                  </span>
                </div>
                <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full text-sm text-zinc-200">
                  <Clock className="w-4 h-4 text-zinc-400" />
                  <span>{movie.duration}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full text-sm text-zinc-200">
                  <Calendar className="w-4 h-4 text-zinc-400" />
                  <span>{movie.releaseDate}</span>
                </div>
              </div>

              <h1 className="text-4xl md:text-5xl font-bold text-white">
                {movie.title}
              </h1>

              <div className="flex flex-wrap gap-2">
                {movie.genre.map((g) => (
                  <span
                    key={g}
                    className="px-3 py-1 bg-zinc-900/80 border border-zinc-700 rounded-full text-xs text-zinc-200"
                  >
                    {g}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-start gap-4">
                <WatchlistToggleButton
                  movie={{
                    id: movie.id,
                    title: movie.title,
                    image: movie.image,
                    rating: movie.rating,
                    year: movie.year,
                    genre: movie.genre,
                  }}
                />
                <Link
                  href={`/movie/${movie.id}?fault=${simulateFault ? "0" : "1"}`}
                  data-testid="toggle-fault-btn"
                  className="px-4 py-3 rounded-lg bg-zinc-900/90 border border-zinc-700 text-xs text-zinc-300 hover:border-amber-500"
                >
                  {simulateFault
                    ? "Restore Upstream API"
                    : "Simulate Upstream Fault (Circuit Breaker)"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content + Progressive Hydration via Suspense */}
      <main className="container mx-auto px-4 py-10">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-10">
            <section>
              <h2 className="text-2xl font-bold mb-3">Overview</h2>
              <p className="text-[var(--text-secondary)] text-base leading-relaxed">
                {movie.description}
              </p>
            </section>

            {/* Client Island: Framer Motion Trailer & Image Carousel */}
            <TrailerMediaCarousel
              movieTitle={movie.title}
              slides={movie.mediaGallery}
            />

            <section>
              <h2 className="text-2xl font-bold mb-4">Awards & Critical Scores</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {movie.awards.map((award) => (
                  <div
                    key={award}
                    className="flex items-center gap-3 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-4 rounded-xl text-sm"
                  >
                    <Award className="w-5 h-5 text-yellow-500 shrink-0" />
                    <span>{award}</span>
                  </div>
                ))}
                <div className="flex items-center gap-3 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-4 rounded-xl text-sm">
                  <BarChart3 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>Metacritic: {movie.metacriticScore}/100</span>
                </div>
                <div className="flex items-center gap-3 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] p-4 rounded-xl text-sm">
                  <BarChart3 className="w-5 h-5 text-rose-400 shrink-0" />
                  <span>Rotten Tomatoes: {movie.rottenTomatoesScore}%</span>
                </div>
              </div>
            </section>

            <Suspense fallback={<SectionSkeleton label="cast credits" />}>
              <MovieCreditsSection movieId={movie.id} />
            </Suspense>

            <Suspense fallback={<SectionSkeleton label="community reviews" />}>
              <MovieReviewsSection movieId={movie.id} />
            </Suspense>
          </div>

          <aside className="space-y-6">
            <div className="sticky top-24 space-y-6">
              <div className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-6">
                <h3 className="font-bold text-lg mb-4">Movie Info</h3>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-[var(--text-muted)]">Director</dt>
                    <dd className="font-medium">{movie.director}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-muted)]">Production</dt>
                    <dd className="font-medium">{movie.productionCompany}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--text-muted)]">Box Office</dt>
                    <dd className="flex items-center gap-1 font-medium">
                      <DollarSign className="w-4 h-4 text-emerald-400" />
                      {movie.boxOffice}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--text-muted)]">Language</dt>
                    <dd className="flex items-center gap-1 font-medium">
                      <Globe className="w-4 h-4 text-blue-400" />
                      {movie.language}
                    </dd>
                  </div>
                </dl>
              </div>

              <AdjacentMoviePreloader
                adjacent={adjacent.map((a) => ({
                  id: a.id,
                  title: a.title,
                  image: a.image,
                  year: a.year,
                  rating: a.rating,
                }))}
              />
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
