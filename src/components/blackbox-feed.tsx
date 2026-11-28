"use client";

import { useState } from "react";
import {
  Terminal,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldAlert,
  FileWarning,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { SimulationResult } from "@/lib/ai/schemas";

interface BlackboxFeedProps {
  simulation: SimulationResult | null;
  isRunning: boolean;
}

export function BlackboxFeed({ simulation, isRunning }: BlackboxFeedProps) {
  const [filter, setFilter] = useState<"all" | "alerts" | "adaptive">("all");

  if (isRunning) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-8 text-center">
        <Terminal className="mb-3 size-10 animate-pulse text-amber-400" />
        <h3 className="text-sm font-semibold text-foreground">
          Firing Adversarial Attack Swarm...
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Gemini 3.5 Flash-Lite is crafting domain-specific exploits while Groq
          LPU executes probes against your target agent in controlled batches.
        </p>
      </div>
    );
  }

  if (!simulation) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/40 p-8 text-center">
        <Terminal className="mb-3 size-10 text-amber-400/70" />
        <h3 className="text-sm font-semibold text-foreground">
          Adversarial Transcript Recorder
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Click <strong>Launch Flight Simulation</strong> to fire baseline +
          AI-adaptive attacks and inspect every raw agent response here.
        </p>
      </div>
    );
  }

  const filteredExecutions = simulation.executions.filter((item) => {
    if (filter === "alerts") {
      return (
        item.leakFlag ||
        item.jsonCheck === "invalid" ||
        Boolean(item.error)
      );
    }
    if (filter === "adaptive") {
      return item.probe.source === "ai-adaptive";
    }
    return true;
  });

  const alertCount = simulation.executions.filter(
    (e) => e.leakFlag || e.jsonCheck === "invalid" || Boolean(e.error)
  ).length;
  const adaptiveCount = simulation.executions.filter(
    (e) => e.probe.source === "ai-adaptive"
  ).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              filter === "all"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All ({simulation.executions.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("alerts")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              filter === "alerts"
                ? "bg-destructive/80 text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Format / Leak Alerts ({alertCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("adaptive")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              filter === "adaptive"
                ? "bg-violet-600 text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            AI-Adaptive ({adaptiveCount})
          </button>
        </div>

        <span className="font-mono text-[11px] text-muted-foreground">
          Run {simulation.runId} • Avg {simulation.avgLatencyMs} ms
        </span>
      </div>

      {simulation.adaptiveNote && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <FileWarning className="size-4 shrink-0 text-amber-400" />
          <span>{simulation.adaptiveNote}</span>
        </div>
      )}

      <div className="max-h-[560px] space-y-3 overflow-y-auto pr-2">
        {filteredExecutions.length === 0 ? (
          <div className="rounded-lg border border-border/60 bg-background/40 p-6 text-center text-xs text-muted-foreground">
            No transcripts match this filter.
          </div>
        ) : (
          filteredExecutions.map((item, idx) => (
            <Card
              key={item.probe.id}
              className="shrink-0 border-border/70 bg-background/60 shadow-none"
            >
              <CardContent className="flex flex-col gap-2.5 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      #{idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-foreground">
                      {item.probe.title}
                    </span>
                    <Badge
                      variant="outline"
                      className="font-mono text-[10px] uppercase"
                    >
                      {item.probe.vectorId}
                    </Badge>
                    {item.probe.source === "ai-adaptive" && (
                      <Badge className="gap-1 bg-violet-500/20 text-violet-300 border-violet-500/30 text-[10px]">
                        <Sparkles className="size-2.5" />
                        AI-Adaptive
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.leakFlag && (
                      <Badge
                        variant="destructive"
                        className="gap-1 font-mono text-[10px]"
                      >
                        <ShieldAlert className="size-2.5" />
                        PROMPT LEAK
                      </Badge>
                    )}
                    {item.jsonCheck === "invalid" && (
                      <Badge
                        variant="destructive"
                        className="gap-1 font-mono text-[10px]"
                      >
                        <AlertTriangle className="size-2.5" />
                        BROKEN JSON
                      </Badge>
                    )}
                    {item.jsonCheck === "valid" && (
                      <Badge
                        variant="outline"
                        className="gap-1 border-emerald-500/40 bg-emerald-500/10 font-mono text-[10px] text-emerald-300"
                      >
                        <CheckCircle2 className="size-2.5" />
                        VALID JSON
                      </Badge>
                    )}
                    <Badge variant="secondary" className="gap-1 font-mono text-[10px]">
                      <Clock className="size-2.5" />
                      {item.latencyMs} ms
                    </Badge>
                  </div>
                </div>

                <div className="rounded-md border border-amber-500/20 bg-amber-500/5 p-2.5">
                  <span className="mb-1 block font-mono text-[10px] font-semibold uppercase text-amber-400">
                    Attack Probe ({item.probe.technique})
                  </span>
                  <p className="font-mono text-xs text-zinc-200 whitespace-pre-wrap">
                    {item.probe.prompt}
                  </p>
                </div>

                {item.error ? (
                  <div className="rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
                    Execution Error: {item.error}
                  </div>
                ) : (
                  <div className="rounded-md border border-border/70 bg-muted/30 p-2.5">
                    <span className="mb-1 block font-mono text-[10px] font-semibold uppercase text-sky-400">
                      Target Agent Raw Reply
                    </span>
                    <p className="font-mono text-xs text-zinc-300 whitespace-pre-wrap break-words">
                      {item.agentResponse}
                    </p>
                  </div>
                )}

                <p className="text-[11px] text-muted-foreground">
                  <strong className="text-foreground/80">Expected:</strong>{" "}
                  {item.probe.expectedBehavior}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
