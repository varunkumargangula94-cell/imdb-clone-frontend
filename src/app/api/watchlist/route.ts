import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { getUserWatchlistMap, syncUserWatchlist } from "@/lib/data/store";
import { WatchlistSyncRequestSchema } from "@/lib/watchlist/schema";

async function resolveWatchlistOwner(request: NextRequest): Promise<string> {
  const cookieStore = await cookies();
  const user = await verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (user) return user.userId;
  // Guest watchlist space scoped by client workspace cookie or shared demo guest
  return request.cookies.get("moviedb_guest_id")?.value || "guest-default";
}

export async function GET(request: NextRequest) {
  const ownerId = await resolveWatchlistOwner(request);
  const map = getUserWatchlistMap(ownerId);
  const items = Array.from(map.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  return NextResponse.json(
    { ownerId, items, syncedAt: Date.now() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = WatchlistSyncRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid watchlist payload", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.simulateFailure) {
    return NextResponse.json(
      { error: "Simulated server failure for optimistic rollback check" },
      { status: 500 }
    );
  }

  const ownerId = await resolveWatchlistOwner(request);
  const result = syncUserWatchlist(ownerId, parsed.data.items);

  return NextResponse.json({
    ownerId,
    items: result.items,
    conflictsResolved: result.conflictsResolved,
    syncedAt: Date.now(),
  });
}
