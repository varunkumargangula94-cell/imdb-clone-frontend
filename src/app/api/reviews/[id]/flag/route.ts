import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { ReviewFlagSchema } from "@/lib/reviews/schema";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cookieStore = await cookies();
  const user = await verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  const review = db.reviews.find((r) => r.id === id && r.deletedAt === null);
  if (!review) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ReviewFlagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid flag payload" }, { status: 400 });
  }

  review.flags.push({
    userId: user?.userId ?? "anonymous",
    reason: parsed.data.reason,
    createdAt: Date.now(),
  });

  return NextResponse.json({
    flagged: true,
    flagsCount: review.flags.length,
  });
}
