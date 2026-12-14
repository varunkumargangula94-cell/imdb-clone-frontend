import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import {
  db,
  emitReviewEvent,
  getIdempotentReview,
  setIdempotentReview,
} from "@/lib/data/store";
import { evaluatePolicy } from "@/lib/security/policy";
import { checkServerRateLimit } from "@/lib/security/rate-limit";
import { ReviewCreateSchema, type ReviewSortOption } from "@/lib/reviews/schema";
import {
  controversialScore,
  moderateReviewContent,
  wilsonScore,
} from "@/lib/reviews/wilson";
import type { ReviewRecord } from "@/lib/data/seed";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const movieId = Number(sp.get("movieId") || "1");
  const sort = (sp.get("sort") || "helpful") as ReviewSortOption;
  const page = Math.max(1, Number(sp.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(5, Number(sp.get("pageSize") || "15")));

  const items = db.reviews.filter(
    (r) => r.movieId === movieId && r.deletedAt === null
  );

  items.sort((a, b) => {
    if (sort === "recent") return b.createdAt - a.createdAt;
    if (sort === "controversial") {
      return (
        controversialScore(b.helpfulUp, b.helpfulDown) -
          controversialScore(a.helpfulUp, a.helpfulDown) ||
        b.createdAt - a.createdAt
      );
    }
    return (
      wilsonScore(b.helpfulUp, b.helpfulDown) -
        wilsonScore(a.helpfulUp, a.helpfulDown) ||
      b.helpfulUp - a.helpfulUp ||
      b.createdAt - a.createdAt
    );
  });

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const paged = items.slice(start, start + pageSize);

  return NextResponse.json({
    items: paged,
    total,
    page,
    pageSize,
    totalPages,
    sort,
  });
}

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const user = await verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  const policy = evaluatePolicy(
    { userId: user?.userId, role: user?.role ?? "anonymous" },
    "review",
    "create"
  );
  if (!policy.allowed || !user) {
    return NextResponse.json(
      { error: policy.reason ?? "Authentication required" },
      { status: 401 }
    );
  }

  const rate = checkServerRateLimit(`reviews:${user.userId}`, {
    capacity: 15,
    refillPerSecond: 1,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please slow down." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const idempotencyKey = request.headers.get("idempotency-key");
  if (idempotencyKey) {
    const existing = getIdempotentReview(`${user.userId}:${idempotencyKey}`);
    if (existing) {
      return NextResponse.json({
        review: existing,
        dedupedByIdempotencyKey: true,
      });
    }
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = ReviewCreateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const titleMod = moderateReviewContent(parsed.data.title);
  const bodyMod = moderateReviewContent(parsed.data.body);
  if (titleMod.blocked || bodyMod.blocked) {
    return NextResponse.json(
      { error: "Review blocked by spam moderation filter (excessive URLs)." },
      { status: 422 }
    );
  }

  const now = Date.now();
  const review: ReviewRecord = {
    id: `rev-${now}-${Math.random().toString(36).slice(2, 7)}`,
    movieId: parsed.data.movieId,
    authorId: user.userId,
    authorName: user.name,
    rating: parsed.data.rating,
    title: titleMod.clean,
    body: bodyMod.clean,
    spoiler: parsed.data.spoiler,
    helpfulUp: 0,
    helpfulDown: 0,
    voters: {},
    flags: [],
    revisions: [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  db.reviews.unshift(review);
  if (idempotencyKey) {
    setIdempotentReview(`${user.userId}:${idempotencyKey}`, review);
  }
  emitReviewEvent({ type: "created", movieId: review.movieId, review });

  return NextResponse.json(
    {
      review,
      moderatedTerms: [...titleMod.flaggedTerms, ...bodyMod.flaggedTerms],
    },
    { status: 201 }
  );
}
