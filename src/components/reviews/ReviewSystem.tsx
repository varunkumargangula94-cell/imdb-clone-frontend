"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Edit3,
  Flag,
  History,
  MessageSquare,
  RotateCcw,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Wifi,
} from "lucide-react";
import type { ReviewRecord } from "@/lib/data/seed";
import type { ReviewSortOption } from "@/lib/reviews/schema";
import { ReviewCreateSchema } from "@/lib/reviews/schema";
import { wilsonScore } from "@/lib/reviews/wilson";
import {
  deleteReviewDraft,
  loadReviewDraft,
  saveReviewDraft,
} from "@/lib/reviews/drafts-idb";
import { useAuth } from "@/components/auth/AuthProvider";

interface ReviewSystemProps {
  movieId: number;
  initialReviews: ReviewRecord[];
  initialTotal: number;
}

export function ReviewSystem({
  movieId,
  initialReviews,
  initialTotal,
}: ReviewSystemProps) {
  const { user, signIn } = useAuth();
  const [reviews, setReviews] = useState<ReviewRecord[]>(initialReviews);
  const [total, setTotal] = useState(initialTotal);
  const [sort, setSort] = useState<ReviewSortOption>("helpful");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // Composer state (autosaved to IndexedDB)
  const [rating, setRating] = useState(9);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [draftStatus, setDraftStatus] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);

  // Edit / Revision / Undo state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);
  const [softDeletedUndo, setSoftDeletedUndo] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [flaggedNotice, setFlaggedNotice] = useState<string | null>(null);

  const fetchReviews = useCallback(
    async (targetPage: number, targetSort: ReviewSortOption) => {
      const res = await fetch(
        `/api/reviews?movieId=${movieId}&page=${targetPage}&pageSize=${pageSize}&sort=${targetSort}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        items: ReviewRecord[];
        total: number;
      };
      setReviews(data.items);
      setTotal(data.total);
    },
    [movieId]
  );

  // Refetch on sort/page change
  useEffect(() => {
    void fetchReviews(page, sort);
  }, [page, sort, fetchReviews]);

  // Load IndexedDB autosaved draft on mount
  useEffect(() => {
    void loadReviewDraft(movieId).then((draft) => {
      if (draft) {
        setRating(draft.rating);
        setTitle(draft.title);
        setBody(draft.body);
        setSpoiler(draft.spoiler);
        setDraftStatus("Draft restored from IndexedDB");
      }
    });
  }, [movieId]);

  // Debounced autosave to IndexedDB
  useEffect(() => {
    if (!title && !body) return;
    const timer = setTimeout(() => {
      void saveReviewDraft({
        movieId,
        rating,
        title,
        body,
        spoiler,
        updatedAt: Date.now(),
        pendingSync: !navigator.onLine,
      }).then(() => setDraftStatus("Draft autosaved to IndexedDB"));
    }, 350);
    return () => clearTimeout(timer);
  }, [movieId, rating, title, body, spoiler]);

  // Live updates via SSE with coalesced batches
  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const es = new EventSource(`/api/reviews/stream?movieId=${movieId}`);
    es.addEventListener("ready", () => setSseConnected(true));
    es.addEventListener("batch", (event) => {
      try {
        const events = JSON.parse((event as MessageEvent).data) as Array<{
          type: string;
          review?: ReviewRecord;
          reviewId?: string;
        }>;
        setReviews((prev) => {
          let next = [...prev];
          for (const evt of events) {
            if (evt.type === "created" && evt.review) {
              const exists = next.some((r) => r.id === evt.review!.id);
              if (!exists && page === 1) {
                next = [evt.review, ...next].slice(0, pageSize);
              }
            } else if (
              (evt.type === "updated" || evt.type === "voted") &&
              evt.review
            ) {
              next = next.map((r) =>
                r.id === evt.review!.id ? evt.review! : r
              );
            } else if (evt.type === "deleted" && evt.reviewId) {
              next = next.filter((r) => r.id !== evt.reviewId);
            }
          }
          return next;
        });
      } catch {
        // ignore malformed chunk
      }
    });
    es.onerror = () => setSseConnected(false);
    return () => es.close();
  }, [movieId, page]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      setFormError("Please sign in first to publish a review.");
      return;
    }

    const parsed = ReviewCreateSchema.safeParse({
      movieId,
      rating,
      title,
      body,
      spoiler,
    });
    if (!parsed.success) {
      setFormError(parsed.error.errors[0]?.message || "Invalid review input");
      return;
    }

    const idempotencyKey = `idem-${movieId}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;
    const tempId = `optimistic-${idempotencyKey}`;
    const optimistic: ReviewRecord = {
      id: tempId,
      movieId,
      authorId: user.userId,
      authorName: user.name,
      rating,
      title,
      body,
      spoiler,
      helpfulUp: 0,
      helpfulDown: 0,
      voters: {},
      flags: [],
      revisions: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deletedAt: null,
    };

    // Optimistic insert
    setReviews((prev) => [optimistic, ...prev.slice(0, pageSize - 1)]);
    setTotal((t) => t + 1);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as {
        review?: ReviewRecord;
        error?: string;
      };
      if (!res.ok || !json.review) {
        // Rollback optimistic review
        setReviews((prev) => prev.filter((r) => r.id !== tempId));
        setTotal((t) => Math.max(0, t - 1));
        setFormError(json.error || "Failed to publish review");
        return;
      }

      // Merge server echo
      setReviews((prev) =>
        prev.map((r) => (r.id === tempId ? json.review! : r))
      );
      setTitle("");
      setBody("");
      setSpoiler(false);
      setDraftStatus("Published & draft cleared");
      await deleteReviewDraft(movieId);
    } catch {
      setReviews((prev) => prev.filter((r) => r.id !== tempId));
      setTotal((t) => Math.max(0, t - 1));
      setFormError("Network error — draft remains safely saved in IndexedDB.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (reviewId: string, vote: "up" | "down") => {
    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              helpfulUp: vote === "up" ? r.helpfulUp + 1 : r.helpfulUp,
              helpfulDown: vote === "down" ? r.helpfulDown + 1 : r.helpfulDown,
            }
          : r
      )
    );
    const res = await fetch(`/api/reviews/${reviewId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vote }),
    });
    if (res.ok) {
      const data = (await res.json()) as { review: ReviewRecord };
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? data.review : r))
      );
    }
  };

  const handleSaveEdit = async (reviewId: string) => {
    const res = await fetch(`/api/reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editTitle,
        body: editBody,
        summary: "Updated review copy",
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { review: ReviewRecord };
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? data.review : r))
      );
      setEditingId(null);
    }
  };

  const handleSoftDelete = async (review: ReviewRecord) => {
    const res = await fetch(`/api/reviews/${review.id}`, { method: "DELETE" });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      setTotal((t) => Math.max(0, t - 1));
      setSoftDeletedUndo({ id: review.id, title: review.title });
    }
  };

  const handleUndoDelete = async () => {
    if (!softDeletedUndo) return;
    const res = await fetch(`/api/reviews/${softDeletedUndo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restore: true }),
    });
    if (res.ok) {
      const data = (await res.json()) as { review: ReviewRecord };
      setReviews((prev) => [data.review, ...prev]);
      setTotal((t) => t + 1);
      setSoftDeletedUndo(null);
    }
  };

  const handleFlag = async (reviewId: string) => {
    const res = await fetch(`/api/reviews/${reviewId}/flag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "abuse" }),
    });
    if (res.ok) {
      setFlaggedNotice("Review flagged for moderator queue.");
      setTimeout(() => setFlaggedNotice(null), 2500);
    }
  };

  return (
    <section
      aria-labelledby="reviews-heading"
      className="space-y-6 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            id="reviews-heading"
            className="text-2xl font-bold flex items-center gap-2"
          >
            <MessageSquare className="w-6 h-6 text-[var(--accent)]" />
            Audience & Critic Reviews ({total})
          </h2>
          <p className="text-xs text-[var(--text-muted)] flex items-center gap-2 mt-1">
            <span
              className={`inline-flex items-center gap-1 ${
                sseConnected ? "text-emerald-400" : "text-[var(--text-muted)]"
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              {sseConnected ? "Live SSE Connected" : "SSE Standby"}
            </span>
            <span>• Wilson Score Ranking • IndexedDB Autosave</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-[var(--text-muted)]">Sort:</label>
          <select
            aria-label="Sort reviews"
            value={sort}
            onChange={(e) => {
              setPage(1);
              setSort(e.target.value as ReviewSortOption);
            }}
            data-testid="reviews-sort-select"
            className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-1.5 text-sm"
          >
            <option value="helpful">Most Helpful (Wilson)</option>
            <option value="recent">Most Recent</option>
            <option value="controversial">Controversial</option>
          </select>
        </div>
      </div>

      {/* Review Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-sm">Write a Review</span>
          {!user ? (
            <button
              type="button"
              onClick={() =>
                void signIn({
                  name: "Alex Mercer",
                  email: "alex@moviedb.demo",
                  role: "user",
                })
              }
              data-testid="review-signin-prompt"
              className="text-xs px-3 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold"
            >
              Sign in as Demo Reviewer
            </button>
          ) : (
            <span className="text-xs text-emerald-400">
              Posting as {user.name}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Headline (min 3 chars)"
            aria-label="Review headline"
            data-testid="review-title-input"
            className="sm:col-span-3 bg-[var(--bg-primary)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm"
          />
          <select
            aria-label="Rating out of 10"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="bg-[var(--bg-primary)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm"
          >
            {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                ★ {r} / 10
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share your critique (min 10 chars, autosaved locally)..."
          aria-label="Review body"
          data-testid="review-body-input"
          className="w-full bg-[var(--bg-primary)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={spoiler}
                onChange={(e) => setSpoiler(e.target.checked)}
              />
              <span>Contains spoilers</span>
            </label>
            {draftStatus && (
              <span className="text-[var(--text-muted)]" data-testid="draft-status">
                {draftStatus}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            data-testid="submit-review-btn"
            className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold text-sm hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? "Publishing..." : "Publish Review"}
          </button>
        </div>

        {formError && (
          <p role="alert" className="text-xs text-red-400">
            {formError}
          </p>
        )}
      </form>

      {softDeletedUndo && (
        <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-zinc-700 text-sm">
          <span>Removed &ldquo;{softDeletedUndo.title}&rdquo;.</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 text-yellow-400 font-semibold hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Undo Delete
          </button>
        </div>
      )}

      {flaggedNotice && (
        <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-700 text-xs text-amber-200">
          {flaggedNotice}
        </div>
      )}

      {/* Animated Review List */}
      <div className="space-y-3" data-testid="reviews-list">
        <AnimatePresence initial={false}>
          {reviews.map((rev) => {
            const isOwner = user?.userId === rev.authorId;
            const wScore = wilsonScore(rev.helpfulUp, rev.helpfulDown).toFixed(2);
            return (
              <motion.article
                key={rev.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="p-4 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-400 text-xs font-bold">
                      <Star className="w-3 h-3 fill-current" />
                      {rev.rating}/10
                    </span>
                    <span className="font-semibold text-sm">{rev.authorName}</span>
                    {rev.spoiler && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-900/60 text-red-200 uppercase">
                        Spoiler
                      </span>
                    )}
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Wilson: {wScore}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    {rev.revisions.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenHistoryId(openHistoryId === rev.id ? null : rev.id)
                        }
                        className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <History className="w-3.5 h-3.5" />
                        {rev.revisions.length} edit(s)
                      </button>
                    )}
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(rev.id);
                            setEditTitle(rev.title);
                            setEditBody(rev.body);
                          }}
                          aria-label="Edit review"
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSoftDelete(rev)}
                          aria-label="Delete review"
                          className="p-1 text-[var(--text-muted)] hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleFlag(rev.id)}
                      aria-label="Report abuse"
                      title="Flag review"
                      className="p-1 text-[var(--text-muted)] hover:text-amber-400"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {editingId === rev.id ? (
                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded px-2.5 py-1.5 text-sm"
                    />
                    <textarea
                      rows={2}
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded px-2.5 py-1.5 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSaveEdit(rev.id)}
                        className="px-3 py-1 rounded bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold"
                      >
                        Save Diff Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 rounded bg-[var(--bg-elevated)] text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className="font-semibold text-base">{rev.title}</h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {rev.body}
                    </p>
                  </>
                )}

                {openHistoryId === rev.id && rev.revisions.length > 0 && (
                  <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs space-y-2">
                    <div className="font-semibold">Revision Diff History</div>
                    {rev.revisions.map((r) => (
                      <div key={r.version} className="space-y-1">
                        <div className="text-[var(--text-muted)]">
                          v{r.version} — {r.summary}
                        </div>
                        <div className="flex flex-wrap gap-1 leading-relaxed">
                          {r.diff.map((tok, i) => (
                            <span
                              key={i}
                              className={
                                tok.op === "add"
                                  ? "bg-emerald-900/70 text-emerald-200 px-1 rounded"
                                  : tok.op === "remove"
                                  ? "bg-red-900/70 text-red-200 line-through px-1 rounded"
                                  : ""
                              }
                            >
                              {tok.text}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => void handleVote(rev.id, "up")}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-elevated)] hover:border-[var(--accent)] border border-transparent"
                  >
                    <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Helpful ({rev.helpfulUp})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVote(rev.id, "down")}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-elevated)] hover:border-[var(--accent)] border border-transparent"
                  >
                    <ThumbsDown className="w-3.5 h-3.5 text-rose-400" />
                    <span>({rev.helpfulDown})</span>
                  </button>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Pagination for 100+ reviews */}
      <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-sm">
        <span className="text-xs text-[var(--text-muted)]">
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            data-testid="reviews-next-page"
            className="px-3 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
