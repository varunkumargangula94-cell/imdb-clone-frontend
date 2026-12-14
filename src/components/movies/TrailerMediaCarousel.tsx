"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, type PanInfo } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  X,
} from "lucide-react";
import type { MovieMediaSlide } from "@/lib/data/seed";

export function TrailerMediaCarousel({
  movieTitle,
  slides,
}: {
  movieTitle: string;
  slides: MovieMediaSlide[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [playingTrailer, setPlayingTrailer] = useState(false);
  const [rovingIndex, setRovingIndex] = useState(0);

  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const safeSlides =
    slides.length > 0
      ? slides
      : [
          {
            id: "fallback-slide",
            type: "image" as const,
            title: `${movieTitle} Still`,
            url: "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=1400&q=80",
            thumbnail:
              "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=600&q=80",
          },
        ];

  const current = safeSlides[activeIndex] ?? safeSlides[0];

  // Autoplay when not interacting or viewing modal
  useEffect(() => {
    if (!autoplay || modalOpen || playingTrailer || safeSlides.length <= 1) {
      return;
    }
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [autoplay, modalOpen, playingTrailer, safeSlides.length]);

  const prefetchSlide = useCallback(
    (idx: number) => {
      const target = safeSlides[idx];
      if (!target || typeof window === "undefined") return;
      const img = new window.Image();
      img.src = target.url;
    },
    [safeSlides]
  );

  const goNext = useCallback(() => {
    setPlayingTrailer(false);
    setActiveIndex((prev) => (prev + 1) % safeSlides.length);
  }, [safeSlides.length]);

  const goPrev = useCallback(() => {
    setPlayingTrailer(false);
    setActiveIndex((prev) => (prev - 1 + safeSlides.length) % safeSlides.length);
  }, [safeSlides.length]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -50 || info.velocity.x < -300) {
      goNext();
    } else if (info.offset.x > 50 || info.velocity.x > 300) {
      goPrev();
    }
  };

  // Roving tabindex keyboard handler for thumbnail strip
  const handleThumbKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let next = idx;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      next = (idx + 1) % safeSlides.length;
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      next = (idx - 1 + safeSlides.length) % safeSlides.length;
    } else if (e.key === "Home") {
      e.preventDefault();
      next = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      next = safeSlides.length - 1;
    } else {
      return;
    }
    setRovingIndex(next);
    setActiveIndex(next);
    thumbRefs.current[next]?.focus();
  };

  const openModal = (trigger: HTMLElement | null) => {
    lastTriggerRef.current = trigger;
    setModalOpen(true);
  };

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setTimeout(() => {
      lastTriggerRef.current?.focus();
    }, 0);
  }, []);

  // Focus trap inside lightbox modal
  useEffect(() => {
    if (!modalOpen) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key !== "Tab" || !modalRef.current) return;
      const focusable = modalRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, closeModal]);

  return (
    <section
      aria-label={`${movieTitle} Trailer and Media Gallery`}
      className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-4 text-white"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Trailers & Stills</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoplay((a) => !a)}
            aria-pressed={autoplay}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs hover:border-yellow-500"
          >
            {autoplay ? (
              <>
                <Pause className="w-3.5 h-3.5" /> Pause Autoplay
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" /> Autoplay
              </>
            )}
          </button>
          <button
            type="button"
            onClick={(e) => openModal(e.currentTarget)}
            aria-label="Open media lightbox"
            data-testid="open-lightbox-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs hover:border-yellow-500"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Expand
          </button>
        </div>
      </div>

      {/* Main Draggable / Swipeable Stage */}
      <div className="relative aspect-video rounded-xl overflow-hidden bg-black">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={handleDragEnd}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
            className="w-full h-full relative cursor-grab active:cursor-grabbing"
          >
            {current.type === "trailer" && playingTrailer && current.embedUrl ? (
              <iframe
                src={`${current.embedUrl}?autoplay=1`}
                title={current.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : (
              <>
                <img
                  src={current.thumbnail || current.url}
                  alt={current.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded bg-yellow-500 text-black font-bold">
                      {current.type}
                    </span>
                    <div className="font-semibold text-base mt-1">
                      {current.title}
                    </div>
                  </div>
                  {current.type === "trailer" && (
                    <button
                      type="button"
                      onClick={() => setPlayingTrailer(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-yellow-500 text-black font-semibold text-sm hover:bg-yellow-400"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Play Trailer
                    </button>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {safeSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              onMouseEnter={() =>
                prefetchSlide(
                  (activeIndex - 1 + safeSlides.length) % safeSlides.length
                )
              }
              aria-label="Previous media slide"
              className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/70 text-white p-2 rounded-full hover:bg-black"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              onMouseEnter={() =>
                prefetchSlide((activeIndex + 1) % safeSlides.length)
              }
              aria-label="Next media slide"
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/70 text-white p-2 rounded-full hover:bg-black"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Roving Tabindex Thumbnail Strip with Inertial Scroll */}
      <div
        role="tablist"
        aria-label="Media thumbnails"
        className="flex gap-3 overflow-x-auto pb-1 scroll-smooth snap-x"
      >
        {safeSlides.map((slide, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={slide.id}
              ref={(el) => {
                thumbRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={rovingIndex === idx ? 0 : -1}
              onKeyDown={(e) => handleThumbKeyDown(e, idx)}
              onMouseEnter={() => prefetchSlide(idx)}
              onClick={() => {
                setPlayingTrailer(false);
                setRovingIndex(idx);
                setActiveIndex(idx);
              }}
              data-testid={`carousel-thumb-${idx}`}
              className={`relative w-32 aspect-video rounded-lg overflow-hidden shrink-0 snap-start border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 ${
                isSelected ? "border-yellow-500 scale-[1.02]" : "border-zinc-800 opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={slide.thumbnail || slide.url}
                alt={slide.title}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              {slide.type === "trailer" && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <Play className="w-5 h-5 text-white fill-current" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Focus-Trapped Lightbox Modal */}
      {modalOpen && (
        <div
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${current.title} Lightbox`}
          data-testid="media-lightbox-dialog"
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-4xl w-full bg-zinc-900 border border-zinc-700 rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <span className="font-semibold text-sm">{current.title}</span>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeModal}
                aria-label="Close lightbox"
                data-testid="close-lightbox-btn"
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              {current.type === "trailer" && current.embedUrl ? (
                <iframe
                  src={current.embedUrl}
                  title={current.title}
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              ) : (
                <img
                  src={current.url}
                  alt={current.title}
                  className="w-full h-full object-contain"
                />
              )}
            </div>
            <div className="flex items-center justify-between px-4 py-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={goPrev}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium"
              >
                Previous
              </button>
              <span className="text-xs text-zinc-400">
                {activeIndex + 1} / {safeSlides.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
