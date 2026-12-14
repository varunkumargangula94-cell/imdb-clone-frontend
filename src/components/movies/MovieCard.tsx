"use client";

import React from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { WatchlistToggleButton } from "@/components/watchlist/WatchlistToggleButton";

export interface MovieCardProps {
  id: number;
  title: string;
  rating: number;
  image: string;
  year: number;
  genre?: string[];
}

export function MovieCard({
  id,
  title,
  rating,
  image,
  year,
  genre = [],
}: MovieCardProps) {
  const queryClient = useQueryClient();

  const prefetchMovie = () => {
    void queryClient.prefetchQuery({
      queryKey: ["movie", id],
      queryFn: async () => {
        const res = await fetch(`/api/movies/${id}`);
        return res.json();
      },
      staleTime: 30_000,
    });
  };

  return (
    <article
      onMouseEnter={prefetchMovie}
      className="group bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl overflow-hidden movie-card-hover flex flex-col h-full"
    >
      <Link href={`/movie/${id}`} className="block relative aspect-[2/3]">
        <img
          src={image}
          alt={title}
          loading="lazy"
          className="w-full h-full object-cover"
        />
        <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-md px-2 py-1 rounded-md flex items-center gap-1">
          <Star className="w-4 h-4 text-yellow-500 fill-current" />
          <span className="text-yellow-400 font-semibold text-sm">{rating}</span>
        </div>
      </Link>
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <Link
              href={`/movie/${id}`}
              className="font-semibold text-base truncate hover:text-[var(--accent)] transition-colors"
            >
              {title}
            </Link>
            <span className="text-[var(--text-muted)] text-xs shrink-0">
              {year}
            </span>
          </div>
          {genre.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {genre.slice(0, 2).map((g) => (
                <span
                  key={g}
                  className="text-xs px-2 py-0.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-full text-[var(--text-secondary)]"
                >
                  {g}
                </span>
              ))}
            </div>
          )}
        </div>
        <WatchlistToggleButton
          compact
          movie={{ id, title, rating, image, year, genre }}
        />
      </div>
    </article>
  );
}
