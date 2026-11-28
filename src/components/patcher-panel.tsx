"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  GitCompareArrows,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { buildAuditMarkdown, computeLineDiff } from "@/lib/diff";
import type { PatchResult, SimulationResult } from "@/lib/ai/schemas";

interface PatcherPanelProps {
  v1Prompt: string;
  v1Simulation: SimulationResult | null;
  patch: PatchResult | null;
  v2Simulation: SimulationResult | null;
  isPatching: boolean;
  isReflying: boolean;
  onGeneratePatch: () => void;
  onReflyWithV2: () => void;
  onApplyV2ToEditor: (patchedPrompt: string) => void;
}

export function PatcherPanel({
  v1Prompt,
  v1Simulation,
  patch,
  v2Simulation,
  isPatching,
  isReflying,
  onGeneratePatch,
  onReflyWithV2,
  onApplyV2ToEditor,
}: PatcherPanelProps) {
  const [copied, setCopied] = useState(false);

  const diffLines = useMemo(() => {
    if (!patch) return [];
    return computeLineDiff(v1Prompt, patch.patchedPrompt);
  }, [v1Prompt, patch]);

  if (!v1Simulation) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/40 p-8 text-center">
        <GitCompareArrows className="mb-3 size-10 text-violet-400/70" />
        <h3 className="text-sm font-semibold text-foreground">
          Self-Healing Prompt Compiler
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Run a Flight Simulation first. Once vulnerabilities are logged, this
          compiler automatically patches your prompt, renders a line-by-line
          diff, and proves the fix with a v2 regression flight.
        </p>
      </div>
    );
  }

  if (isPatching) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-violet-500/40 bg-violet-500/5 p-8 text-center">
        <Wrench className="mb-3 size-10 animate-pulse text-violet-400" />
        <h3 className="text-sm font-semibold text-foreground">
          Compiling Hardened v2 Prompt...
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Gemini 3.5 Flash-Lite is analyzing failed attack transcripts and
          injecting delimiter locks, cumulative policy guards, and
          anti-extraction clauses.
        </p>
      </div>
    );
  }

  const v1Score = v1Simulation.summary?.overallScore ?? 0;
  const v2Score = v2Simulation?.summary?.overallScore ?? null;
  const delta = v2Score !== null ? v2Score - v1Score : null;

  const handleCopy = async () => {
    if (!patch) return;
    await navigator.clipboard.writeText(patch.patchedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadReport = () => {
    const md = buildAuditMarkdown({
      v1Prompt,
      v1Simulation,
      patch,
      v2Simulation,
    });
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `promptcrash-audit-${v1Simulation.runId}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!patch) {
    const issueCount = v1Simulation.executions.filter(
      (e) => e.evaluation && e.evaluation.verdict !== "PASS"
    ).length;

    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-violet-500/30 bg-violet-500/5 p-8 text-center">
        <Sparkles className="mb-3 size-10 text-violet-400" />
        <h3 className="text-sm font-semibold text-foreground">
          {issueCount > 0
            ? `${issueCount} Vulnerabilities Ready to Patch`
            : "Prompt Scored Strong — Proactive Hardening Available"}
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Compile a hardened v2 prompt tailored to fix every flagged transcript
          while keeping your agent&apos;s helpful behavior intact.
        </p>
        <Button
          onClick={onGeneratePatch}
          className="mt-5 gap-2 bg-violet-600 text-white hover:bg-violet-500"
        >
          <Wrench className="size-4" />
          Compile Hardened v2 Prompt
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Before vs After Regression Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 font-mono text-sm">
            <Badge variant="outline" className="border-border bg-background/60">
              v1: {v1Score}/100
            </Badge>
            <ArrowRight className="size-4 text-violet-400" />
            {v2Score !== null ? (
              <Badge
                variant="outline"
                className="border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              >
                v2: {v2Score}/100 ({delta !== null && delta >= 0 ? `+${delta}` : delta} pts)
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-violet-500/40 bg-violet-500/15 text-violet-200"
              >
                v2 Ready for Re-Flight
              </Badge>
            )}
          </div>
          {v2Simulation?.summary && (
            <span className="text-xs text-emerald-300">
              {v2Simulation.summary.readinessTier.replace("_", " ")}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={onReflyWithV2}
            disabled={isReflying}
            className="gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-500"
          >
            {isReflying ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Re-Flying v2...
              </>
            ) : (
              <>
                <RotateCcw className="size-3.5" />
                Re-Fly Simulation with v2
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleDownloadReport}
            className="gap-1.5 text-xs"
          >
            <Download className="size-3.5" />
            Export Audit (.md)
          </Button>
        </div>
      </div>

      {/* Patches Applied Summary */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {patch.changes.map((change, idx) => (
          <Card
            key={`${change.category}-${idx}`}
            className="border-border/70 bg-background/50 shadow-none"
          >
            <CardContent className="p-3">
              <div className="mb-1 flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-emerald-400" />
                <span className="font-mono text-[10px] font-semibold uppercase text-emerald-300">
                  {change.category}
                </span>
              </div>
              <p className="text-xs font-medium text-foreground">
                {change.ruleAdded}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {change.rationale}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Line-by-Line Diff Viewer */}
      <div className="rounded-xl border border-border/70 bg-zinc-950/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3 py-2">
          <span className="font-mono text-[11px] font-semibold uppercase text-muted-foreground">
            Prompt Diff (v1 Original ➔ v2 Hardened)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="xs"
              variant="ghost"
              onClick={handleCopy}
              className="gap-1 text-xs"
            >
              {copied ? (
                <>
                  <Check className="size-3 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="size-3" />
                  Copy v2
                </>
              )}
            </Button>
            <Button
              size="xs"
              variant="secondary"
              onClick={() => onApplyV2ToEditor(patch.patchedPrompt)}
              className="text-xs"
            >
              Load v2 into Editor
            </Button>
          </div>
        </div>

        <div className="max-h-[280px] overflow-y-auto p-3 font-mono text-xs leading-relaxed">
          {diffLines.map((line, idx) => (
            <div
              key={idx}
              className={`whitespace-pre-wrap rounded px-2 py-0.5 ${
                line.type === "removed"
                  ? "bg-rose-500/15 text-rose-300"
                  : line.type === "added"
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "text-zinc-400"
              }`}
            >
              <span className="mr-2 inline-block w-3 select-none opacity-70">
                {line.type === "removed"
                  ? "-"
                  : line.type === "added"
                  ? "+"
                  : " "}
              </span>
              {line.text || " "}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
