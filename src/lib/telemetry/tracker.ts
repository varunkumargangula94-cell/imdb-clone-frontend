import { listCircuitSnapshots } from "@/lib/resilience/circuit-breaker";

export interface TelemetryTrace {
  id: string;
  timestamp: number;
  kind: "request" | "error" | "web-vital" | "cache" | "circuit";
  name: string;
  durationMs?: number;
  value?: number;
  rating?: "good" | "needs-improvement" | "poor";
  status?: number;
  meta?: Record<string, string | number | boolean>;
}

const MAX_TRACES = 250;
const traces: TelemetryTrace[] = [];

export function recordTelemetry(
  event: Omit<TelemetryTrace, "id" | "timestamp">
): TelemetryTrace {
  const entry: TelemetryTrace = {
    ...event,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: Date.now(),
  };
  traces.unshift(entry);
  if (traces.length > MAX_TRACES) {
    traces.length = MAX_TRACES;
  }
  return entry;
}

export function getTelemetrySummary() {
  const webVitals: Record<string, TelemetryTrace> = {};
  let totalRequests = 0;
  let errorCount = 0;
  let totalDuration = 0;

  for (const t of traces) {
    if (t.kind === "web-vital" && !webVitals[t.name]) {
      webVitals[t.name] = t;
    }
    if (t.kind === "request") {
      totalRequests += 1;
      totalDuration += t.durationMs ?? 0;
    }
    if (t.kind === "error") {
      errorCount += 1;
    }
  }

  return {
    totalRequests,
    errorCount,
    avgLatencyMs: totalRequests > 0 ? Math.round(totalDuration / totalRequests) : 0,
    webVitals: Object.values(webVitals),
    circuits: listCircuitSnapshots(),
    recentTraces: traces.slice(0, 60),
  };
}

export function clearTelemetry(): void {
  traces.length = 0;
}
