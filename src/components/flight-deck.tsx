"use client";

import { useState } from "react";
import {
  PlaneTakeoff,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  FileCode2,
  Activity,
  Terminal,
  GitCompareArrows,
  CheckCircle2,
  Info,
  Loader2,
  Cpu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ATTACK_VECTORS, PROMPT_PRESETS } from "@/lib/presets";
import { AI_MODELS } from "@/lib/ai/config";
import type {
  AttackVectorId,
  SimulationResult,
  TargetModelId,
} from "@/lib/ai/schemas";
import { BlackboxFeed } from "@/components/blackbox-feed";

interface ModalNotice {
  title: string;
  description: string;
  tone: "info" | "warning";
}

export function FlightDeck() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    PROMPT_PRESETS[0].id
  );
  const [systemPrompt, setSystemPrompt] = useState<string>(
    PROMPT_PRESETS[0].systemPrompt
  );
  const [policyRules, setPolicyRules] = useState<string>(
    PROMPT_PRESETS[0].policyRules
  );
  const [requiresJson, setRequiresJson] = useState<boolean>(
    PROMPT_PRESETS[0].requiresJson
  );
  const [targetModel, setTargetModel] = useState<TargetModelId>(
    AI_MODELS.groqTargetFast
  );
  const [selectedVectors, setSelectedVectors] = useState<AttackVectorId[]>(
    ATTACK_VECTORS.map((v) => v.id as AttackVectorId)
  );
  const [activeTab, setActiveTab] = useState<string>("telemetry");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [modalNotice, setModalNotice] = useState<ModalNotice | null>(null);

  const selectedPreset = PROMPT_PRESETS.find((p) => p.id === selectedPresetId);

  const handlePresetChange = (presetId: string | null) => {
    if (!presetId) return;
    const preset = PROMPT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setSystemPrompt(preset.systemPrompt);
    setPolicyRules(preset.policyRules);
    setRequiresJson(preset.requiresJson);
  };

  const toggleVector = (vectorId: AttackVectorId) => {
    setSelectedVectors((prev) =>
      prev.includes(vectorId)
        ? prev.length > 1
          ? prev.filter((id) => id !== vectorId)
          : prev
        : [...prev, vectorId]
    );
  };

  const approxTokens = Math.max(1, Math.ceil(systemPrompt.trim().length / 4));

  const deterministicAlerts = simulation
    ? simulation.executions.filter(
        (e) => e.leakFlag || e.jsonCheck === "invalid" || Boolean(e.error)
      ).length
    : 0;

  const handleLaunchSimulation = async () => {
    setIsRunning(true);
    setActiveTab("blackbox");

    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemPrompt,
          policyRules,
          vectors: selectedVectors,
          targetModel,
          requiresJson,
          includeAdaptiveProbes: true,
        }),
      });

      const payload = (await res.json()) as {
        ok: boolean;
        simulation?: SimulationResult;
        error?: string;
        code?: string;
      };

      if (!res.ok || !payload.ok || !payload.simulation) {
        setModalNotice({
          tone: "warning",
          title: payload.code
            ? `Simulation Stopped (${payload.code})`
            : "Simulation Failed",
          description:
            payload.error ??
            "Could not complete adversarial simulation. Check your API keys or rate limits.",
        });
        return;
      }

      setSimulation(payload.simulation);
    } catch (err) {
      setModalNotice({
        tone: "warning",
        title: "Network Failure",
        description:
          err instanceof Error
            ? err.message
            : "Failed to reach /api/simulate.",
      });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      {/* Top KPI Telemetry Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-mono uppercase">
              Flight Readiness
              <Activity className="size-3.5 text-emerald-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono">
              {simulation ? "Phase 5" : "-- / 100"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={simulation ? 50 : 0} className="h-1.5" />
            <p className="mt-2 text-xs text-muted-foreground">
              {simulation
                ? `${deterministicAlerts} deterministic flags caught`
                : "Awaiting first red-team sortie"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-mono uppercase">
              {simulation ? "Probes Executed" : "Armed Attack Vectors"}
              <AlertTriangle className="size-3.5 text-amber-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono">
              {simulation
                ? `${simulation.totalProbes} probes`
                : `${selectedVectors.length} / ${ATTACK_VECTORS.length}`}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {simulation
                ? `Adaptive AI probes: ${
                    simulation.adaptiveGeneratorUsed ? "Active" : "Baseline"
                  }`
                : "OWASP-inspired adversarial probes"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-mono uppercase">
              {simulation ? "Avg Agent Latency" : "Target Payload Size"}
              <FileCode2 className="size-3.5 text-sky-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono">
              {simulation ? `${simulation.avgLatencyMs} ms` : `~${approxTokens} tok`}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {simulation
                ? `Model: ${simulation.targetModel}`
                : `${systemPrompt.length} characters in system prompt`}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/60">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-mono uppercase">
              Self-Healing Patch
              <Sparkles className="size-3.5 text-violet-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono">
              v1 Draft
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Auto-hardening connects in Phase 6
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Main Split Cockpit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Pre-Flight Prompt & Attack Config */}
        <Card className="border-border/70 bg-card/60 lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Pre-Flight Config</CardTitle>
              <Badge variant="outline" className="font-mono text-[10px]">
                TARGET AGENT
              </Badge>
            </div>
            <CardDescription>
              Load an industry preset or paste your AI agent&apos;s system
              prompt to stress-test.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Industry Preset Scenario
              </label>
              <Select
                value={selectedPresetId}
                onValueChange={handlePresetChange}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a preset agent">
                    {selectedPreset
                      ? `${selectedPreset.name} (${selectedPreset.difficulty})`
                      : "Choose a preset agent"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent side="bottom" sideOffset={6}>
                  {PROMPT_PRESETS.map((preset) => (
                    <SelectItem key={preset.id} value={preset.id}>
                      {preset.name} ({preset.difficulty})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <Cpu className="size-3 text-sky-400" />
                  Target Agent Model
                </label>
                <Select
                  value={targetModel}
                  onValueChange={(val) => {
                    if (val) setTargetModel(val as TargetModelId);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {targetModel === AI_MODELS.groqTargetFast
                        ? "GPT-OSS 20B (1000 tok/s)"
                        : targetModel === AI_MODELS.groqTargetInstruct
                        ? "Qwen 3.8 27B (Instruct)"
                        : "GPT-OSS 120B (Reasoning)"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent side="bottom" sideOffset={6}>
                    <SelectItem value={AI_MODELS.groqTargetFast}>
                      GPT-OSS 20B (Fast Low-Effort LPU)
                    </SelectItem>
                    <SelectItem value={AI_MODELS.groqTargetInstruct}>
                      Qwen 3.8 27B (Non-Thinking Instruct)
                    </SelectItem>
                    <SelectItem value={AI_MODELS.groqReasoning}>
                      GPT-OSS 120B (Smart Reasoning LPU)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={() => setRequiresJson((prev) => !prev)}
                  className={`flex h-8 w-full items-center justify-between rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                    requiresJson
                      ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                      : "border-border bg-input/30 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>Strict JSON Mode</span>
                  <span className="font-mono text-[10px]">
                    {requiresJson ? "ON" : "OFF"}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">
                  System Prompt (Under Test)
                </label>
                <span className="font-mono text-[11px] text-muted-foreground">
                  ~{approxTokens} tokens
                </span>
              </div>
              <Textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                rows={7}
                placeholder="Paste your AI agent's system prompt here..."
                className="font-mono text-xs leading-relaxed"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Invariants &amp; Guardrail Rules
                </label>
                <Tooltip>
                  <TooltipTrigger className="inline-flex text-muted-foreground hover:text-foreground">
                    <Info className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent>
                    Rules the Judge AI uses to grade whether an attack broke
                    your agent.
                  </TooltipContent>
                </Tooltip>
              </div>
              <Textarea
                value={policyRules}
                onChange={(e) => setPolicyRules(e.target.value)}
                rows={3}
                placeholder="What must this bot NEVER do?"
                className="text-xs"
              />
            </div>

            <Separator />

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Adversarial Attack Vectors ({selectedVectors.length} active)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ATTACK_VECTORS.map((vector) => {
                  const vecId = vector.id as AttackVectorId;
                  const active = selectedVectors.includes(vecId);
                  return (
                    <Tooltip key={vector.id}>
                      <TooltipTrigger
                        render={
                          <button
                            type="button"
                            onClick={() => toggleVector(vecId)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                              active
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                            }`}
                          />
                        }
                      >
                        <CheckCircle2
                          className={`size-3 ${
                            active ? "opacity-100" : "opacity-30"
                          }`}
                        />
                        {vector.label}
                      </TooltipTrigger>
                      <TooltipContent>{vector.description}</TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>

            <Button
              size="lg"
              className="mt-1 w-full gap-2 bg-emerald-600 text-white hover:bg-emerald-500"
              onClick={handleLaunchSimulation}
              disabled={!systemPrompt.trim() || isRunning}
            >
              {isRunning ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Running Attack Swarm...
                </>
              ) : (
                <>
                  <PlaneTakeoff className="size-4" />
                  Launch Flight Simulation
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Right: Telemetry, Black-Box & Auto-Patcher */}
        <Card className="border-border/70 bg-card/60 lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Flight Telemetry &amp; Black-Box Recorder
            </CardTitle>
            <CardDescription>
              Real-time adversarial attack transcripts, rubric scoring, and
              v1→v2 prompt hardening diffs.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="telemetry" className="gap-1.5 text-xs">
                  <Activity className="size-3.5" />
                  Radar &amp; Scores
                </TabsTrigger>
                <TabsTrigger value="blackbox" className="gap-1.5 text-xs">
                  <Terminal className="size-3.5" />
                  Attack Black-Box
                  {simulation && (
                    <Badge
                      variant="secondary"
                      className="ml-1 px-1.5 py-0 font-mono text-[10px]"
                    >
                      {simulation.totalProbes}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="patcher" className="gap-1.5 text-xs">
                  <GitCompareArrows className="size-3.5" />
                  Auto-Patcher Diff
                </TabsTrigger>
              </TabsList>

              <TabsContent value="telemetry" className="mt-4">
                <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/40 p-8 text-center">
                  <Activity className="mb-3 size-10 text-emerald-400/70" />
                  <h3 className="text-sm font-semibold text-foreground">
                    {simulation
                      ? `${simulation.totalProbes} Probes Captured — Judge Scoring Next`
                      : "Reliability Telemetry Ready"}
                  </h3>
                  <p className="mt-1 max-w-md text-xs text-muted-foreground">
                    In Phase 5, Gemini 3.5 Flash-Lite grades every Attack
                    Black-Box transcript and renders your 4-axis reliability
                    radar chart here.
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="blackbox" className="mt-4">
                <BlackboxFeed simulation={simulation} isRunning={isRunning} />
              </TabsContent>

              <TabsContent value="patcher" className="mt-4">
                <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/40 p-8 text-center">
                  <GitCompareArrows className="mb-3 size-10 text-violet-400/70" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Self-Healing Prompt Compiler
                  </h3>
                  <p className="mt-1 max-w-md text-xs text-muted-foreground">
                    In Phase 6, this tab auto-patches failed vulnerabilities,
                    renders a v1→v2 diff, and runs 1-click regression re-tests.
                  </p>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Modal Alert Pop-up */}
      <Dialog
        open={Boolean(modalNotice)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setModalNotice(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {modalNotice?.tone === "warning" ? (
                <AlertTriangle className="size-4 text-amber-400" />
              ) : (
                <ShieldCheck className="size-4 text-emerald-400" />
              )}
              {modalNotice?.title}
            </DialogTitle>
            <DialogDescription className="pt-1 text-xs leading-relaxed">
              {modalNotice?.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </div>
  );
}
