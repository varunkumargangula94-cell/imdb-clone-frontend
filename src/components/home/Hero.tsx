"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Play, Star } from "lucide-react";

const featuredMovies = [
  {
    id: 1,
    title: "Dune: Part Two",
    rating: 8.8,
    releaseDate: "March 1, 2024",
    description:
      "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the universe, he must prevent a terrible future only he can foresee.",
    image:
      "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: 3,
    title: "Oppenheimer",
    rating: 8.9,
    releaseDate: "July 21, 2023",
    description:
      "The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb. A gripping tale of genius, conscience, and the price of scientific progress.",
    image:
      "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=1600&q=80",
  },
];

export function Hero() {
  const [currentMovie, setCurrentMovie] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentMovie((prev) => (prev + 1) % featuredMovies.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const movie = featuredMovies[currentMovie];

  return (
    <section className="relative h-[78vh] min-h-[480px] overflow-hidden">
      <div className="absolute inset-0">
        <img
          src={movie.image}
          alt={movie.title}
          fetchPriority="high"
          loading="eager"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-primary)] via-black/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-primary)] via-black/45 to-transparent" />
      </div>

      <div className="relative container mx-auto px-4 h-full flex items-end pb-14">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full">
              <Star className="w-4 h-4 text-yellow-500 fill-current" />
              <span className="text-yellow-400 font-semibold text-sm">
                {movie.rating}
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-zinc-200 text-sm">
              <Calendar className="w-4 h-4" />
              <span>{movie.releaseDate}</span>
            </div>
          </div>

          <h1 className="text-4xl md:text-6xl font-bold mb-4 text-white">
            {movie.title}
          </h1>
          <p className="text-zinc-200 text-base md:text-lg mb-8 line-clamp-3 max-w-xl">
            {movie.description}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={`/movie/${movie.id}`}
              className="bg-yellow-500 text-black px-7 py-3 rounded-xl font-semibold inline-flex items-center gap-2 hover:bg-yellow-400 transition-transform hover:scale-105"
            >
              <Play className="w-5 h-5" />
              Watch Trailer
            </Link>
            <Link
              href={`/movie/${movie.id}`}
              className="bg-zinc-900/85 backdrop-blur-md text-white px-7 py-3 rounded-xl font-semibold hover:bg-zinc-800 transition-transform hover:scale-105 border border-zinc-700"
            >
              More Info
            </Link>
          </div>
        </div>

        <div className="absolute bottom-8 right-6 flex gap-2">
          {featuredMovies.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Show featured movie ${item.title}`}
              onClick={() => setCurrentMovie(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                currentMovie === index
                  ? "bg-yellow-500 w-8"
                  : "bg-zinc-500 w-4 hover:bg-zinc-400"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
