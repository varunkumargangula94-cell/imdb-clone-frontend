import { NextResponse, type NextRequest } from "next/server";
import { getTelemetrySummary, recordTelemetry } from "@/lib/telemetry/tracker";
import { globalCoalescer } from "@/lib/resilience/coalesce";
import { getServerCacheStats } from "@/lib/cache/server-cache";

export async function GET() {
  return NextResponse.json({
    ...getTelemetrySummary(),
    coalescer: globalCoalescer.getStats(),
    serverCache: getServerCacheStats(),
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    kind?: "web-vital" | "request" | "error" | "cache" | "circuit";
    name?: string;
    value?: number;
    rating?: "good" | "needs-improvement" | "poor";
    durationMs?: number;
  } | null;

  if (!body || !body.name) {
    return NextResponse.json({ error: "Invalid telemetry event" }, { status: 400 });
  }

  const recorded = recordTelemetry({
    kind: body.kind ?? "web-vital",
    name: body.name,
    value: body.value,
    rating: body.rating,
    durationMs: body.durationMs,
  });
  return NextResponse.json({ ok: true, id: recorded.id });
}
