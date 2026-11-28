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
}
