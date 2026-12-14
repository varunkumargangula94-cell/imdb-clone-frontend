import React from "react";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { Users } from "lucide-react";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";
import { SEED_ACTORS, getLocalizedField } from "@/lib/data/seed";
import { getDictionary, resolveLocale } from "@/lib/i18n/dictionaries";

export default async function ActorSimilarSlot({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const headerStore = await headers();
  const locale = resolveLocale(
    cookieStore.get("moviedb_locale")?.value || headerStore.get("accept-language")
  );
  const dict = getDictionary(locale);
  const actor = await unifiedMovieProvider.fetchActorById(Number(id));
  if (!actor) return null;

  const similar = SEED_ACTORS.filter((a) =>
    actor.similarActorIds.includes(a.id)
  );

  return (
    <section className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-5 h-full">
      <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
        <Users className="w-5 h-5 text-[var(--accent)]" />
        {dict.similarActors}
      </h2>
      <div className="space-y-3">
        {similar.map((peer) => (
          <Link
            key={peer.id}
            href={`/actor/${peer.id}?lang=${locale}`}
            className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors"
          >
            <img
              src={peer.image}
              alt={peer.name}
              loading="lazy"
              className="w-11 h-11 rounded-full object-cover shrink-0"
            />
            <div className="min-w-0">
              <div className="font-semibold text-sm truncate">
                {getLocalizedField(peer.alternateNames, locale)}
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                ★ {peer.stats.avgRating} • {peer.stats.moviesCount} {dict.titles}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
