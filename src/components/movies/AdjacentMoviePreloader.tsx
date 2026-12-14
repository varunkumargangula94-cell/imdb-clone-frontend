"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";

interface AdjacentMovie {
  id: number;
  title: string;
  image: string;
  year: number;
  rating: number;
}

export function AdjacentMoviePreloader({
  adjacent,
}: {
  adjacent: AdjacentMovie[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    for (const m of adjacent) {
      router.prefetch(`/movie/${m.id}`);
    }
  }, [adjacent, router]);

  const warmMovie = (id: number) => {
    router.prefetch(`/movie/${id}`);
    void queryClient.prefetchQuery({
      queryKey: ["movie", id],
      queryFn: () => fetch(`/api/movies/${id}`).then((r) => r.json()),
    });
  };

  if (adjacent.length === 0) return null;

  return (
    <section
      aria-label="Adjacent Movies"
      className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-5"
    >
      <h2 className="font-bold text-lg mb-3">Up Next (Keyed Preload)</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {adjacent.map((m) => (
          <Link
            key={m.id}
            href={`/movie/${m.id}`}
            onMouseEnter={() => warmMovie(m.id)}
            onFocus={() => warmMovie(m.id)}
            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={m.image}
                alt={m.title}
                loading="lazy"
                className="w-12 h-16 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="font-semibold text-sm truncate">{m.title}</div>
                <div className="text-xs text-[var(--text-muted)]">
                  {m.year} • ★ {m.rating}
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[var(--accent)] shrink-0" />
          </Link>
        ))}
      </div>
    </section>
  );
}
