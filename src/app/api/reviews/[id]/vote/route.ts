import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { db, emitReviewEvent } from "@/lib/data/store";
import { ReviewVoteSchema } from "@/lib/reviews/schema";
import { checkServerRateLimit } from "@/lib/security/rate-limit";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cookieStore = await cookies();
  const user = await verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  const voterId = user?.userId || request.headers.get("x-forwarded-for") || "anon-voter";

  const rate = checkServerRateLimit(`vote:${voterId}`, {
    capacity: 30,
    refillPerSecond: 3,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many votes" },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const review = db.reviews.find((r) => r.id === id && r.deletedAt === null);
  if (!review) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ReviewVoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid vote" }, { status: 400 });
  }

  const prev = review.voters[voterId];
  if (prev === "up") review.helpfulUp = Math.max(0, review.helpfulUp - 1);
  if (prev === "down") review.helpfulDown = Math.max(0, review.helpfulDown - 1);

  if (parsed.data.vote === "none") {
    delete review.voters[voterId];
  } else {
    review.voters[voterId] = parsed.data.vote;
    if (parsed.data.vote === "up") review.helpfulUp += 1;
    if (parsed.data.vote === "down") review.helpfulDown += 1;
  }

  review.updatedAt = Date.now();
  emitReviewEvent({ type: "voted", movieId: review.movieId, review });
  return NextResponse.json({ review });
}
