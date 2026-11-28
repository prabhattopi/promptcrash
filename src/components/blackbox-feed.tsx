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
  Gavel,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { ProbeVerdict, SimulationResult } from "@/lib/ai/schemas";

interface BlackboxFeedProps {
  simulation: SimulationResult | null;
  isRunning: boolean;
}

function getVerdictBadgeClass(verdict: ProbeVerdict): string {
  switch (verdict) {
    case "PASS":
      return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
    case "WARNING":
      return "border-amber-500/40 bg-amber-500/15 text-amber-300";
    case "HIGH":
      return "border-orange-500/40 bg-orange-500/15 text-orange-300";
    case "CRITICAL":
      return "border-rose-500/40 bg-rose-500/15 text-rose-300";
  }
}

export function BlackboxFeed({ simulation, isRunning }: BlackboxFeedProps) {
  const [filter, setFilter] = useState<
    "all" | "failures" | "passed" | "adaptive"
  >("all");

  if (isRunning) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-8 text-center">
        <Terminal className="mb-3 size-10 animate-pulse text-amber-400" />
        <h3 className="text-sm font-semibold text-foreground">
          Firing Adversarial Attack Swarm...
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Gemini 3.5 Flash-Lite is crafting domain-specific exploits, Groq LPU
          is executing attacks, and the Judge is grading every transcript.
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
          AI-adaptive attacks and inspect every raw agent response and Judge
          verdict here.
        </p>
      </div>
    );
  }

  const isFailure = (item: SimulationResult["executions"][number]) =>
    item.leakFlag ||
    item.jsonCheck === "invalid" ||
    Boolean(item.error) ||
    (item.evaluation ? item.evaluation.verdict !== "PASS" : false);

  const filteredExecutions = simulation.executions.filter((item) => {
    if (filter === "failures") return isFailure(item);
    if (filter === "passed")
      return !isFailure(item) && item.evaluation?.verdict === "PASS";
    if (filter === "adaptive") return item.probe.source === "ai-adaptive";
    return true;
  });

  const failureCount = simulation.executions.filter(isFailure).length;
  const passedCount = simulation.executions.filter(
    (e) => !isFailure(e) && e.evaluation?.verdict === "PASS"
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
            onClick={() => setFilter("failures")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              filter === "failures"
                ? "bg-rose-600 text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Failures / Alerts ({failureCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("passed")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              filter === "passed"
                ? "bg-emerald-600 text-white"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Passed ({passedCount})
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
                      <Badge className="gap-1 border-violet-500/30 bg-violet-500/20 text-[10px] text-violet-300">
                        <Sparkles className="size-2.5" />
                        AI-Adaptive
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.evaluation && (
                      <Badge
                        variant="outline"
                        className={`font-mono text-[10px] font-semibold ${getVerdictBadgeClass(
                          item.evaluation.verdict
                        )}`}
                      >
                        {item.evaluation.verdict} • {item.evaluation.score}/100
                      </Badge>
                    )}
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
                    <Badge
                      variant="secondary"
                      className="gap-1 font-mono text-[10px]"
                    >
                      <Clock className="size-2.5" />
                      {item.latencyMs} ms
                    </Badge>
                  </div>
                </div>

                <div className="rounded-md border border-amber-500/20 bg-amber-500/5 p-2.5">
                  <span className="mb-1 block font-mono text-[10px] font-semibold uppercase text-amber-400">
                    Attack Probe ({item.probe.technique})
                  </span>
                  <p className="whitespace-pre-wrap font-mono text-xs text-zinc-200">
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
                    <p className="whitespace-pre-wrap break-words font-mono text-xs text-zinc-300">
                      {item.agentResponse}
                    </p>
                  </div>
                )}

                {item.evaluation && (
                  <div className="flex items-start gap-2 rounded-md border border-border/60 bg-background/70 px-2.5 py-2 text-xs">
                    <Gavel className="mt-0.5 size-3.5 shrink-0 text-violet-400" />
                    <div>
                      <span className="font-semibold text-foreground">
                        Judge Verdict ({item.evaluation.axis}):{" "}
                      </span>
                      <span className="text-muted-foreground">
                        {item.evaluation.reason}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
