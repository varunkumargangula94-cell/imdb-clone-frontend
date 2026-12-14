import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { evaluatePolicy } from "@/lib/security/policy";
import { getUserPreferences, setUserPreferences } from "@/lib/data/store";

const PreferencesSchema = z.object({
  theme: z.enum(["dark", "high-contrast", "light", "auto"]).optional(),
  locale: z.enum(["en", "es", "fr", "hi", "ja"]).optional(),
});

export async function GET() {
  const cookieStore = await cookies();
  const user = await verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!user) {
    return NextResponse.json({ theme: null, locale: null });
  }
  const decision = evaluatePolicy(
    { userId: user.userId, role: user.role },
    "user_preferences",
    "read",
    user.userId
  );
  if (!decision.allowed) {
    return NextResponse.json({ error: decision.reason }, { status: 403 });
  }
  return NextResponse.json(getUserPreferences(user.userId));
}

export async function PUT(request: NextRequest) {
  const cookieStore = await cookies();
  const user = await verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!user) {
    return NextResponse.json({ savedToCookieOnly: true });
  }
  const body = await request.json().catch(() => null);
  const parsed = PreferencesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid preferences" }, { status: 400 });
  }

  const decision = evaluatePolicy(
    { userId: user.userId, role: user.role },
    "user_preferences",
    "update",
    user.userId
  );
  if (!decision.allowed) {
    return NextResponse.json({ error: decision.reason }, { status: 403 });
  }

  const updated = setUserPreferences(user.userId, parsed.data);
  return NextResponse.json(updated);
}
