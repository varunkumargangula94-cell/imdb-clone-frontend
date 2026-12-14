import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { applyReviewEdit, db, emitReviewEvent } from "@/lib/data/store";
import { evaluatePolicy } from "@/lib/security/policy";
import { ReviewUpdateSchema } from "@/lib/reviews/schema";
import { moderateReviewContent } from "@/lib/reviews/wilson";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cookieStore = await cookies();
  const user = await verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  const review = db.reviews.find((r) => r.id === id);
  if (!review) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  const policy = evaluatePolicy(
    { userId: user?.userId, role: user?.role ?? "anonymous" },
    "review",
    "update",
    review.authorId
  );
  if (!policy.allowed || !user) {
    return NextResponse.json(
      { error: policy.reason ?? "Unauthorized" },
      { status: user ? 403 : 401 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    restore?: boolean;
    rating?: number;
    title?: string;
    body?: string;
    spoiler?: boolean;
    summary?: string;
  } | null;

  if (body?.restore) {
    review.deletedAt = null;
    review.updatedAt = Date.now();
    emitReviewEvent({ type: "updated", movieId: review.movieId, review });
    return NextResponse.json({ review });
  }

  const parsed = ReviewUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review update", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const cleanTitle = parsed.data.title
    ? moderateReviewContent(parsed.data.title).clean
    : undefined;
  const cleanBody = parsed.data.body
    ? moderateReviewContent(parsed.data.body).clean
    : undefined;

  applyReviewEdit(review, {
    ...parsed.data,
    title: cleanTitle,
    body: cleanBody,
  });

  emitReviewEvent({ type: "updated", movieId: review.movieId, review });
  return NextResponse.json({ review });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cookieStore = await cookies();
  const user = await verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  const review = db.reviews.find((r) => r.id === id);
  if (!review) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  const policy = evaluatePolicy(
    { userId: user?.userId, role: user?.role ?? "anonymous" },
    "review",
    "delete",
    review.authorId
  );
  if (!policy.allowed || !user) {
    return NextResponse.json(
      { error: policy.reason ?? "Unauthorized" },
      { status: user ? 403 : 401 }
    );
  }

  review.deletedAt = Date.now();
  emitReviewEvent({
    type: "deleted",
    movieId: review.movieId,
    reviewId: review.id,
  });

  return NextResponse.json({ ok: true, id: review.id, deletedAt: review.deletedAt });
}
