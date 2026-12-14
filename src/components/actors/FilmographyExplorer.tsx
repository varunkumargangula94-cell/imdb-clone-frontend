"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useVirtualizer } from "@tanstack/react-virtual";
import { RefreshCw, Search, Star } from "lucide-react";
import type { ActorCredit } from "@/lib/data/seed";
import type { Dictionary, SupportedLocale } from "@/lib/i18n/dictionaries";
import { SUPPORTED_LOCALES, DICTIONARIES } from "@/lib/i18n/dictionaries";

interface FilmographyExplorerProps {
  actorId: number;
  credits: ActorCredit[];
  locale: SupportedLocale;
  dict: Dictionary;
}

export function FilmographyExplorer({
  actorId,
  credits,
  locale,
  dict,
}: FilmographyExplorerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [decadeFilter, setDecadeFilter] = useState("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"year" | "rating">("year");
  const [revalidating, setRevalidating] = useState(false);
  const [revalMessage, setRevalMessage] = useState<string | null>(null);

  const genres = useMemo(() => {
    const set = new Set<string>();
    credits.forEach((c) => c.genre.forEach((g) => set.add(g)));
    return Array.from(set).sort();
  }, [credits]);

  const roles = useMemo(() => {
    const set = new Set<string>();
    credits.forEach((c) => set.add(c.roleType));
    return Array.from(set);
  }, [credits]);

  const decades = useMemo(() => {
    const set = new Set<string>();
    credits.forEach((c) => set.add(`${Math.floor(c.year / 10) * 10}s`));
    return Array.from(set).sort().reverse();
  }, [credits]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return credits
      .filter((c) => {
        if (decadeFilter !== "all") {
          const dec = `${Math.floor(c.year / 10) * 10}s`;
          if (dec !== decadeFilter) return false;
        }
        if (genreFilter !== "all" && !c.genre.includes(genreFilter)) {
          return false;
        }
        if (roleFilter !== "all" && c.roleType !== roleFilter) {
          return false;
        }
        if (q) {
          const localizedTitle = (
            c.alternateTitles[locale] ?? c.title
          ).toLowerCase();
          return (
            localizedTitle.includes(q) ||
            c.title.toLowerCase().includes(q) ||
            c.role.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === "rating" ? b.rating - a.rating : b.year - a.year
      );
  }, [credits, decadeFilter, genreFilter, roleFilter, search, sortBy, locale]);

  const scrollParentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 88,
    overscan: 6,
  });

  const handleLocaleChange = (nextLocale: SupportedLocale) => {
    document.cookie = `moviedb_locale=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    router.push(`/actor/${actorId}?lang=${nextLocale}`);
    router.refresh();
  };

  const handleOnDemandRevalidate = async () => {
    setRevalidating(true);
    setRevalMessage(null);
    try {
      const res = await fetch("/api/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: `/actor/${actorId}`,
          tag: `actor-${actorId}`,
        }),
      });
      if (res.ok) {
        setRevalMessage(dict.revalidated);
        router.refresh();
      }
    } finally {
      setRevalidating(false);
    }
  };

  return (
    <section
      aria-labelledby="filmography-heading"
      className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 id="filmography-heading" className="text-2xl font-bold">
            {dict.filmographyExplorer}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {filtered.length} {dict.creditsShown} (virtualized list)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
            <span>{dict.languageLabel}:</span>
            <select
              aria-label={dict.languageLabel}
              value={locale}
              onChange={(e) =>
                handleLocaleChange(e.target.value as SupportedLocale)
              }
              data-testid="actor-locale-select"
              className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2 py-1 text-xs text-[var(--text-primary)]"
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc} value={loc}>
                  {DICTIONARIES[loc].localeLabel}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleOnDemandRevalidate}
            disabled={revalidating}
            data-testid="isr-revalidate-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-xs font-medium"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${revalidating ? "animate-spin" : ""}`}
            />
            <span>
              {revalidating ? dict.revalidating : dict.revalidateProfile}
            </span>
          </button>
          {revalMessage && (
            <span className="text-xs text-emerald-400">{revalMessage}</span>
          )}
        </div>
      </div>

      {/* Faceted Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={dict.searchCredits}
            aria-label={dict.searchCredits}
            data-testid="filmography-search"
            className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl pl-9 pr-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>

        <select
          aria-label={dict.filterYear}
          value={decadeFilter}
          onChange={(e) => setDecadeFilter(e.target.value)}
          data-testid="filmography-year-filter"
          className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-sm text-[var(--text-primary)]"
        >
          <option value="all">{dict.allYears}</option>
          {decades.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          aria-label={dict.filterGenre}
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
          data-testid="filmography-genre-filter"
          className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-sm text-[var(--text-primary)]"
        >
          <option value="all">{dict.allGenres}</option>
          {genres.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label={dict.filterRole}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            data-testid="filmography-role-filter"
            className="flex-1 min-w-[120px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-sm text-[var(--text-primary)]"
          >
            <option value="all">{dict.allRoles}</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            aria-label={dict.sortBy}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "year" | "rating")}
            className="flex-1 min-w-[110px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl px-2 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="year">{dict.sortYearDesc}</option>
            <option value="rating">{dict.sortRatingDesc}</option>
          </select>
        </div>
      </div>

      {/* Virtualized Filmography Container */}
      <div
        ref={scrollParentRef}
        data-testid="filmography-virtual-list"
        className="h-[440px] overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2"
      >
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const credit = filtered[virtualRow.index];
            const displayTitle =
              credit.alternateTitles[locale] ?? credit.title;
            return (
              <div
                key={credit.id}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className="p-1"
              >
                <div className="h-full flex items-center justify-between gap-4 px-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={credit.image}
                      alt={displayTitle}
                      loading="lazy"
                      className="w-12 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/movie/${credit.movieId}`}
                        className="font-semibold text-sm hover:text-[var(--accent)] truncate block"
                      >
                        {displayTitle}
                      </Link>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        {credit.role} • {credit.roleType} • {credit.year}
                      </p>
                      <div className="flex gap-1 mt-1">
                        {credit.genre.slice(0, 2).map((g) => (
                          <span
                            key={g}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <div className="flex items-center gap-1 text-xs font-semibold text-yellow-400">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{credit.rating}</span>
                    </div>
                    <Link
                      href={`/movie/${credit.movieId}`}
                      className="hidden sm:inline-block text-xs px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] transition-colors"
                    >
                      {dict.viewMovie}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
