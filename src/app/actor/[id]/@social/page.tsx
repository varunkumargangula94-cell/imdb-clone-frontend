import React from "react";
import { cookies, headers } from "next/headers";
import { ExternalLink, Globe, Instagram, Twitter } from "lucide-react";
import { unifiedMovieProvider } from "@/lib/providers/movie-provider";
import { getDictionary, resolveLocale } from "@/lib/i18n/dictionaries";

export default async function ActorSocialSlot({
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

  const links = [
    { label: "Instagram", href: actor.socialMedia.instagram, Icon: Instagram },
    { label: "X / Twitter", href: actor.socialMedia.twitter, Icon: Twitter },
    { label: "IMDb Profile", href: actor.socialMedia.imdb, Icon: Globe },
  ];

  return (
    <section className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-5 h-full">
      <h2 className="font-bold text-lg mb-4">{dict.socialMedia}</h2>
      <div className="space-y-3">
        {links.map(({ label, href, Icon }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors text-sm"
          >
            <span className="flex items-center gap-2.5 font-medium">
              <Icon className="w-4 h-4 text-[var(--accent)]" />
              {label}
            </span>
            <ExternalLink className="w-4 h-4 text-[var(--text-muted)]" />
          </a>
        ))}
      </div>
    </section>
  );
}
