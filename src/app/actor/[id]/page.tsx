import React from "react";
import { cookies, headers } from "next/headers";
import { Award, Calendar, MapPin, Star } from "lucide-react";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";
import { buildSignedImageUrl } from "@/lib/security/image-signing";
import { evaluatePolicy, sanitizeActorProjection } from "@/lib/security/policy";
import { getLocalizedField, type ActorRecord } from "@/lib/data/seed";
import { getDictionary, resolveLocale } from "@/lib/i18n/dictionaries";
import { FilmographyExplorer } from "@/components/actors/FilmographyExplorer";

export const revalidate = 120;

export default async function ActorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const cookieStore = await cookies();
  const headerStore = await headers();
  const nonce = headerStore.get("x-nonce") || undefined;

  const locale = resolveLocale(
    sp.lang ||
      cookieStore.get("moviedb_locale")?.value ||
      headerStore.get("accept-language")
  );
  const dict = getDictionary(locale);

  const policy = evaluatePolicy({ role: "anonymous" }, "actor", "read");
  if (!policy.allowed) {
    return <div className="p-8 text-red-400">{policy.reason}</div>;
  }

  const rawActor = await unifiedMovieProvider.fetchActorById(Number(id));
  if (!rawActor) {
    return <div className="p-8">Actor not found.</div>;
  }

  const actor = sanitizeActorProjection(
    rawActor as unknown as Record<string, unknown>,
    { role: "anonymous" }
  ) as unknown as ActorRecord;

  const signedPortrait = await buildSignedImageUrl(actor.image, { w: 420, q: 82 });
  const signedCover = await buildSignedImageUrl(actor.coverImage, {
    w: 1280,
    q: 75,
  });

  const localizedName = getLocalizedField(actor.alternateNames, locale);
  const localizedBio = getLocalizedField(actor.biography, locale);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: actor.name,
    alternateName: Object.values(actor.alternateNames),
    birthDate: actor.birthDate,
    birthPlace: actor.birthPlace,
    nationality: actor.nationality,
    description: localizedBio,
    image: actor.image,
    sameAs: [
      actor.socialMedia.imdb,
      actor.socialMedia.instagram,
      actor.socialMedia.twitter,
    ],
  };

  return (
    <div className="space-y-8">
      <link rel="preload" as="image" href={signedPortrait} fetchPriority="high" />
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* LCP-optimized Hero Banner */}
      <div className="relative min-h-[300px] sm:h-[360px] rounded-2xl overflow-hidden border border-[var(--border-subtle)]">
        <img
          src={signedCover}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-primary)] via-[var(--bg-primary)]/70 to-transparent" />
        <div className="relative h-full flex items-end p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end gap-6">
            <img
              src={signedPortrait}
              alt={localizedName}
              width={168}
              height={168}
              fetchPriority="high"
              loading="eager"
              decoding="sync"
              className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl object-cover border-4 border-[var(--bg-primary)] shadow-2xl shrink-0"
            />
            <div>
              <span className="inline-block text-xs uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] font-bold mb-2">
                ISR + Edge Signed Media • {locale.toUpperCase()}
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold mb-2">
                {localizedName}
              </h1>
              {localizedName !== actor.name && (
                <p className="text-sm text-[var(--text-muted)] mb-2">
                  {actor.name}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-yellow-500 fill-current" />
                  {actor.stats.avgRating} {dict.avgRating}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-purple-400" />
                  {actor.stats.totalAwards} {dict.totalAwards}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  {actor.birthDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  {actor.birthPlace}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Biography & Personal Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Profile Facts</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-[var(--text-muted)]">{dict.born}</dt>
              <dd className="font-medium">{actor.birthDate}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">{dict.placeOfBirth}</dt>
              <dd className="font-medium">{actor.birthPlace}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">{dict.movies}</dt>
              <dd className="font-medium">
                {actor.stats.moviesCount} {dict.titles}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">{dict.upcomingProjects}</dt>
              <dd className="space-y-1 mt-1">
                {actor.upcomingProjects.map((u) => (
                  <div
                    key={u.title}
                    className="text-xs p-2 rounded-lg bg-[var(--bg-elevated)]"
                  >
                    <span className="font-semibold">{u.title}</span> — {u.role} (
                    {u.expectedRelease})
                  </div>
                ))}
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-2 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-3">{dict.biography}</h2>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            {localizedBio}
          </p>
        </div>
      </div>

      {/* Client Hydrated Virtualized Filmography Explorer */}
      <FilmographyExplorer
        actorId={actor.id}
        credits={actor.credits}
        locale={locale}
        dict={dict}
      />
    </div>
  );
}
