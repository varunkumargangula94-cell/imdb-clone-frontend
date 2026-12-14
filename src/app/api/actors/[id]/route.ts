import { NextResponse, type NextRequest } from "next/server";
import { SEED_ACTORS } from "@/lib/data/seed";
import { evaluatePolicy, sanitizeActorProjection } from "@/lib/security/policy";
import { buildSignedImageUrl } from "@/lib/security/image-signing";

export const runtime = "edge";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);
  const policy = evaluatePolicy({ role: "anonymous" }, "actor", "read");
  if (!policy.allowed) {
    return NextResponse.json({ error: policy.reason }, { status: 403 });
  }

  const actor = SEED_ACTORS.find((a) => a.id === numericId) ?? SEED_ACTORS[0];
  if (!actor) {
    return NextResponse.json({ error: "Actor not found" }, { status: 404 });
  }

  const sanitized = sanitizeActorProjection(
    actor as unknown as Record<string, unknown>,
    { role: "anonymous" }
  );
  const signedPortrait = await buildSignedImageUrl(actor.image, { w: 480, q: 82 });
  const signedCover = await buildSignedImageUrl(actor.coverImage, { w: 1280, q: 75 });

  return NextResponse.json(
    {
      ...sanitized,
      signedPortrait,
      signedCover,
      edgeServedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "X-Runtime": "edge",
      },
    }
  );
}
