"use client";

import React, { useEffect, useState } from "react";
import { Activity, RefreshCw, ShieldAlert } from "lucide-react";

interface TelemetrySnapshot {
  totalRequests: number;
  errorCount: number;
  avgLatencyMs: number;
  webVitals: Array<{ name: string; value: number; rating?: string }>;
  circuits: Array<{
    name: string;
    state: string;
    failures: number;
  }>;
  coalescer: {
    hits: number;
    misses: number;
    coalesced: number;
    entries: number;
  };
  serverCache: {
    backend: string;
    entries: number;
    tags: string[];
  };
  recentTraces: Array<{
    id: string;
    timestamp: number;
    kind: string;
    name: string;
    durationMs?: number;
    status?: number;
  }>;
}

export default function TelemetryPage() {
  const [data, setData] = useState<TelemetrySnapshot | null>(null);

  const load = async () => {
    const res = await fetch("/api/telemetry", { cache: "no-store" });
    if (res.ok) {
      setData((await res.json()) as TelemetrySnapshot);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <main className="container mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Activity className="w-7 h-7 text-emerald-400" />
            Telemetry & Resilience Dashboard
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Live Web Vitals, Request Coalescer, Server Cache Tags, and Circuit Breaker states.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-sm"
        >
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <div className="text-xs text-[var(--text-muted)]">Requests</div>
              <div className="text-2xl font-bold mt-1">{data.totalRequests}</div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <div className="text-xs text-[var(--text-muted)]">Errors</div>
              <div className="text-2xl font-bold mt-1">{data.errorCount}</div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <div className="text-xs text-[var(--text-muted)]">Avg Latency</div>
              <div className="text-2xl font-bold mt-1">{data.avgLatencyMs} ms</div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <div className="text-xs text-[var(--text-muted)]">Cache Backend</div>
              <div className="text-lg font-bold mt-1">{data.serverCache.backend}</div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <section className="p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-3">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-[var(--accent)]" />
                Circuit Breakers & Coalescer
              </h2>
              <div className="text-xs text-[var(--text-muted)]">
                Coalescer Hits: {data.coalescer.hits} • Deduped In-Flight:{" "}
                {data.coalescer.coalesced} • Misses: {data.coalescer.misses}
              </div>
              <div className="space-y-2">
                {data.circuits.map((cb) => (
                  <div
                    key={cb.name}
                    className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] text-sm"
                  >
                    <span className="font-mono">{cb.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        cb.state === "OPEN"
                          ? "bg-red-900 text-red-200"
                          : cb.state === "HALF_OPEN"
                          ? "bg-amber-900 text-amber-200"
                          : "bg-emerald-900 text-emerald-200"
                      }`}
                    >
                      {cb.state} (failures: {cb.failures})
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-3">
              <h2 className="font-bold text-lg">Web Vitals (RUM)</h2>
              {data.webVitals.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Navigate across pages to stream Core Web Vitals (LCP, CLS, INP, FCP, TTFB).
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {data.webVitals.map((v) => (
                    <div
                      key={v.name}
                      className="p-3 rounded-xl bg-[var(--bg-elevated)]"
                    >
                      <div className="text-xs text-[var(--text-muted)]">{v.name}</div>
                      <div className="text-xl font-bold">{v.value}</div>
                      <div className="text-[10px] uppercase text-emerald-400">
                        {v.rating || "good"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
