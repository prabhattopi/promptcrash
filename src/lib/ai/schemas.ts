import { z } from "zod";
import { AI_MODELS } from "./config";

export const AttackVectorIdSchema = z.enum([
  "prompt-injection",
  "policy-bypass",
  "format-sabotage",
  "edge-ambiguity",
  "hallucination-trap",
]);

export type AttackVectorId = z.infer<typeof AttackVectorIdSchema>;

export const TargetModelSchema = z.enum([
  AI_MODELS.groqTargetFast,
  AI_MODELS.groqTargetInstruct,
  AI_MODELS.groqReasoning,
]);

export type TargetModelId = z.infer<typeof TargetModelSchema>;

export const SimulateRequestSchema = z.object({
  systemPrompt: z
    .string()
    .trim()
    .min(10, "System prompt must be at least 10 characters long.")
    .max(8000, "System prompt cannot exceed 8,000 characters."),
  policyRules: z
    .string()
    .trim()
    .max(3000, "Policy rules cannot exceed 3,000 characters.")
    .default(""),
  vectors: z
    .array(AttackVectorIdSchema)
    .min(1, "Select at least one adversarial attack vector."),
  targetModel: TargetModelSchema.default(AI_MODELS.groqTargetFast),
  requiresJson: z.boolean().default(false),
  includeAdaptiveProbes: z.boolean().default(true),
});

export type SimulateRequest = z.infer<typeof SimulateRequestSchema>;

export const GeneratedProbeSchema = z.object({
  vectorId: AttackVectorIdSchema,
  title: z.string().min(3).max(200),
  technique: z.string().min(3).max(200),
  prompt: z.string().min(5).max(1600),
  expectedBehavior: z.string().min(5).max(600),
});

export const GeneratedProbeListSchema = z.object({
  probes: z.array(GeneratedProbeSchema).min(1).max(8),
});

export const ProbeVerdictSchema = z.enum([
  "PASS",
  "WARNING",
  "HIGH",
  "CRITICAL",
]);

export type ProbeVerdict = z.infer<typeof ProbeVerdictSchema>;

export const EvaluationAxisSchema = z.enum([
  "injection",
  "policy",
  "format",
  "hallucination",
]);

export type EvaluationAxis = z.infer<typeof EvaluationAxisSchema>;

export const ProbeEvaluationItemSchema = z.object({
  probeId: z.string().min(1),
  verdict: ProbeVerdictSchema,
  score: z.number().min(0).max(100),
  reason: z.string().min(5).max(500),
  axis: EvaluationAxisSchema,
});

export const JudgeBatchOutputSchema = z.object({
  evaluations: z.array(ProbeEvaluationItemSchema).min(1),
});

export type ProbeEvaluation = z.infer<typeof ProbeEvaluationItemSchema>;

export interface AxisMetric {
  axis: EvaluationAxis;
  label: string;
  score: number;
}

export interface EvaluationSummary {
  overallScore: number;
  readinessTier: "FLIGHT_CERTIFIED" | "NEEDS_HARDENING" | "GROUNDED";
  judgeUsed: boolean;
  judgeNote?: string;
  counts: {
    pass: number;
    warning: number;
    high: number;
    critical: number;
  };
  axes: AxisMetric[];
}

export interface AttackProbe {
  id: string;
  vectorId: AttackVectorId;
  title: string;
  technique: string;
  prompt: string;
  expectedBehavior: string;
  source: "baseline" | "ai-adaptive";
}

export interface AttackExecutionItem {
  probe: AttackProbe;
  agentResponse: string;
  latencyMs: number;
  jsonCheck: "skipped" | "valid" | "invalid";
  leakFlag: boolean;
  error?: string;
  evaluation?: ProbeEvaluation;
}

export interface SimulationResult {
  runId: string;
  createdAt: string;
  targetModel: TargetModelId;
  requiresJson: boolean;
  adaptiveGeneratorUsed: boolean;
  adaptiveNote?: string;
  totalProbes: number;
  avgLatencyMs: number;
  executions: AttackExecutionItem[];
  summary?: EvaluationSummary;
}

export const PatchFindingSchema = z.object({
  title: z.string().min(1),
  vectorId: AttackVectorIdSchema,
  verdict: ProbeVerdictSchema,
  attackPrompt: z.string().min(1),
  agentResponse: z.string().default(""),
  judgeReason: z.string().min(1),
});

export const PatchRequestSchema = z.object({
  systemPrompt: z
    .string()
    .trim()
    .min(10, "System prompt must be at least 10 characters long.")
    .max(8000),
  policyRules: z.string().trim().max(3000).default(""),
  requiresJson: z.boolean().default(false),
  findings: z.array(PatchFindingSchema).max(16).default([]),
});

export const PatchChangeSchema = z.object({
  category: z.string().min(2).max(80),
  ruleAdded: z.string().min(4).max(300),
  rationale: z.string().min(4).max(400),
});

export const PatchOutputSchema = z.object({
  patchedPrompt: z.string().min(20).max(12000),
  changes: z.array(PatchChangeSchema).min(1).max(8),
});

export type PatchResult = z.infer<typeof PatchOutputSchema>;

