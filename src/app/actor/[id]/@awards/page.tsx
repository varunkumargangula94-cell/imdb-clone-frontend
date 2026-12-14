import React from "react";
import { cookies, headers } from "next/headers";
import { Award, Trophy } from "lucide-react";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";
import { getDictionary, resolveLocale } from "@/lib/i18n/dictionaries";

export default async function ActorAwardsSlot({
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

  return (
    <section className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-5 h-full">
      <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
        <Trophy className="w-5 h-5 text-[var(--accent)]" />
        {dict.awardsAndNominations}
      </h2>
      <div className="space-y-3">
        {actor.awards.map((award, idx) => (
          <div
            key={`${award.name}-${idx}`}
            className="flex items-start gap-3 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
          >
            <Award
              className={`w-4 h-4 mt-1 shrink-0 ${
                award.won ? "text-yellow-400" : "text-[var(--text-muted)]"
              }`}
            />
            <div className="text-sm">
              <div className="font-semibold">
                {award.name} ({award.year})
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                {award.category} • {award.film}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
