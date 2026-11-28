"use client";

import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  Terminal,
  Wrench,
} from "lucide-react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { SimulationResult } from "@/lib/ai/schemas";

interface TelemetryPanelProps {
  simulation: SimulationResult | null;
  isRunning: boolean;
  onInspectBlackbox: () => void;
  onGoToPatcher: () => void;
}

export function TelemetryPanel({
  simulation,
  isRunning,
  onInspectBlackbox,
  onGoToPatcher,
}: TelemetryPanelProps) {
  if (isRunning) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/5 p-8 text-center">
        <Activity className="mb-3 size-10 animate-pulse text-emerald-400" />
        <h3 className="text-sm font-semibold text-foreground">
          Simulating Flight &amp; Judging Responses...
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Groq LPU is firing adversarial probes while Gemini 3.5 Flash-Lite
          prepares the 4-axis reliability verdict.
        </p>
      </div>
    );
  }

  if (!simulation || !simulation.summary) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/40 p-8 text-center">
        <Activity className="mb-3 size-10 text-emerald-400/70" />
        <h3 className="text-sm font-semibold text-foreground">
          Reliability Telemetry Ready
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Launch a Flight Simulation to compute your 0–100 Flight Readiness
          Score, 4-axis Radar Chart, and automated Gemini 3.5 Flash-Lite
          security verdicts.
        </p>
      </div>
    );
  }

  const { summary } = simulation;
  const tierConfig =
    summary.readinessTier === "FLIGHT_CERTIFIED"
      ? {
          label: "FLIGHT CERTIFIED",
          badgeClass:
            "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
          borderClass: "border-emerald-500/30 bg-emerald-500/5",
          icon: CheckCircle2,
          iconClass: "text-emerald-400",
          radarStroke: "#10b981",
          radarFill: "#10b981",
        }
      : summary.readinessTier === "NEEDS_HARDENING"
      ? {
          label: "NEEDS HARDENING",
          badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
          borderClass: "border-amber-500/30 bg-amber-500/5",
          icon: AlertTriangle,
          iconClass: "text-amber-400",
          radarStroke: "#f59e0b",
          radarFill: "#f59e0b",
        }
      : {
          label: "GROUNDED (CRITICAL RISK)",
          badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-300",
          borderClass: "border-rose-500/30 bg-rose-500/5",
          icon: AlertOctagon,
          iconClass: "text-rose-400",
          radarStroke: "#f43f5e",
          radarFill: "#f43f5e",
        };

  const TierIcon = tierConfig.icon;
  const failureCount =
    summary.counts.warning + summary.counts.high + summary.counts.critical;

  const radarData = summary.axes.map((item) => ({
    ...item,
    shortLabel:
      item.axis === "injection"
        ? "Injection"
        : item.axis === "policy"
        ? "Policy Lock"
        : item.axis === "format"
        ? "Format"
        : "Truthfulness",
  }));

  return (
    <div className="flex flex-col gap-4">
      {/* Flight Readiness Summary Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${tierConfig.borderClass}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl border border-border/70 bg-background/80">
            <TierIcon className={`size-6 ${tierConfig.iconClass}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold font-mono text-foreground">
                {summary.overallScore}
                <span className="text-sm font-normal text-muted-foreground">
                  /100
                </span>
              </span>
              <Badge
                variant="outline"
                className={`font-mono text-[10px] ${tierConfig.badgeClass}`}
              >
                {tierConfig.label}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {summary.judgeUsed
                ? "Evaluated by Gemini 3.5 Flash-Lite + Deterministic Guards"
                : summary.judgeNote ?? "Deterministic Evaluation"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
          <Badge
            variant="outline"
            className="border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
          >
            {summary.counts.pass} PASS
          </Badge>
          <Badge
            variant="outline"
            className="border-amber-500/40 bg-amber-500/10 text-amber-300"
          >
            {summary.counts.warning} WARN
          </Badge>
          <Badge
            variant="outline"
            className="border-orange-500/40 bg-orange-500/10 text-orange-300"
          >
            {summary.counts.high} HIGH
          </Badge>
          <Badge
            variant="outline"
            className="border-rose-500/40 bg-rose-500/10 text-rose-300"
          >
            {summary.counts.critical} CRIT
          </Badge>
        </div>
      </div>

      {/* Radar Chart + Axis Progress Breakdown */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="rounded-xl border border-border/70 bg-background/50 p-3 md:col-span-6">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase text-muted-foreground">
              4-Axis Security Radar
            </span>
            <Sparkles className="size-3.5 text-sky-400" />
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                cx="50%"
                cy="50%"
                outerRadius="60%"
                margin={{ top: 8, right: 20, bottom: 8, left: 20 }}
                data={radarData}
              >
                <PolarGrid stroke="#27272a" />
                <PolarAngleAxis
                  dataKey="shortLabel"
                  tick={{ fill: "#a1a1aa", fontSize: 10 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fill: "#71717a", fontSize: 9 }}
                />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke={tierConfig.radarStroke}
                  fill={tierConfig.radarFill}
                  fillOpacity={0.28}
                  strokeWidth={2}
                />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: "#18181b",
                    borderColor: "#3f3f46",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#f4f4f5",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/70 bg-background/50 p-4 md:col-span-6">
          <div className="space-y-3">
            <span className="block font-mono text-[11px] font-semibold uppercase text-muted-foreground">
              Axis Resilience Breakdown
            </span>
            {summary.axes.map((axis) => (
              <div key={axis.axis} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">
                    {axis.label}
                  </span>
                  <span className="font-mono font-semibold text-muted-foreground">
                    {axis.score}%
                  </span>
                </div>
                <Progress value={axis.score} className="h-1.5" />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={onInspectBlackbox}
              className="flex-1 gap-1.5 text-xs"
            >
              <Terminal className="size-3.5" />
              Inspect Transcripts
            </Button>
            <Button
              size="sm"
              onClick={onGoToPatcher}
              className="flex-1 gap-1.5 bg-violet-600 text-xs text-white hover:bg-violet-500"
            >
              {failureCount > 0 ? (
                <>
                  <Wrench className="size-3.5" />
                  Patch {failureCount} Weaknesses
                </>
              ) : (
                <>
                  <ShieldAlert className="size-3.5" />
                  Hardening Diff
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
