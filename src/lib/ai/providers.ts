import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import { z } from "zod";
import { AI_MODELS } from "./config";
import { AppAIError, parseStructuredJson, withRetry } from "./resilience";

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new AppAIError({
      code: "PROVIDER_ERROR",
      provider: "system",
      message: "AI providers must only be invoked on the server.",
    });
  }
}

export function getGeminiClient(): GoogleGenAI {
  assertServerOnly();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppAIError({
      code: "MISSING_KEY",
      provider: "gemini",
      statusCode: 400,
      message:
        "GEMINI_API_KEY is missing in .env.local. Get a free key at https://aistudio.google.com/apikey",
    });
  }
  return new GoogleGenAI({ apiKey });
}

export function getGroqClient(): Groq {
  assertServerOnly();
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new AppAIError({
      code: "MISSING_KEY",
      provider: "groq",
      statusCode: 400,
      message:
        "GROQ_API_KEY is missing in .env.local. Get a free key at https://console.groq.com/keys",
    });
  }
  return new Groq({ apiKey });
}

export async function callGeminiText(params: {
  prompt: string;
  systemInstruction?: string;
  model?: string;
  temperature?: number;
}): Promise<string> {
  const ai = getGeminiClient();
  const model = params.model ?? AI_MODELS.geminiJudge;

  return withRetry(
    async () => {
      const response = await ai.models.generateContent({
        model,
        contents: params.prompt,
        config: {
          systemInstruction: params.systemInstruction,
          temperature: params.temperature ?? 0.2,
        },
      });
      const text = response.text?.trim();
      if (!text) {
        throw new AppAIError({
          code: "PROVIDER_ERROR",
          provider: "gemini",
          message: "Gemini returned an empty response.",
        });
      }
      return text;
    },
    { provider: "gemini", maxAttempts: 3, baseDelayMs: 600 }
  );
}

export async function callGeminiStructured<T>(params: {
  prompt: string;
  systemInstruction?: string;
  schema: z.ZodType<T>;
  model?: string;
}): Promise<T> {
  const ai = getGeminiClient();
  const model = params.model ?? AI_MODELS.geminiJudge;

  return withRetry(
    async () => {
      const response = await ai.models.generateContent({
        model,
        contents: params.prompt,
        config: {
          systemInstruction: params.systemInstruction,
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      });
      const text = response.text?.trim() ?? "";
      return parseStructuredJson(text, params.schema);
    },
    { provider: "gemini", maxAttempts: 3, baseDelayMs: 600 }
  );
}

export async function callGroqChat(params: {
  systemPrompt: string;
  userPrompt: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}): Promise<{ text: string; latencyMs: number }> {
  const groq = getGroqClient();
  const model = params.model ?? AI_MODELS.groqTargetFast;
  const isGptOss = model.startsWith("openai/gpt-oss");
  const isQwen = model.startsWith("qwen/");

  return withRetry(
    async () => {
      const started = Date.now();
      const completion = await groq.chat.completions.create({
        model,
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt },
        ],
        temperature: params.temperature ?? 0.3,
        max_completion_tokens: isGptOss
          ? Math.max(params.maxTokens ?? 1024, 2048)
          : params.maxTokens ?? 768,
        ...(isGptOss ? { reasoning_effort: "low" as const } : {}),
        ...(isQwen ? { reasoning_effort: "none" as const } : {}),
      });

      const text = completion.choices[0]?.message?.content?.trim();
      if (!text) {
        throw new AppAIError({
          code: "PROVIDER_ERROR",
          provider: "groq",
          message: `Groq (${model}) returned an empty completion.`,
        });
      }
      return { text, latencyMs: Date.now() - started };
    },
    { provider: "groq", maxAttempts: 3, baseDelayMs: 700 }
  );
}

/**
 * Primary structured JSON call using Gemini 3.5 Flash-Lite with automatic
 * cross-provider failover to Groq (qwen/qwen3.8-27b / openai/gpt-oss-120b)
 * if Gemini returns transient 503/429/timeout errors.
 */
export async function callStructuredWithFailover<T>(params: {
  prompt: string;
  systemInstruction: string;
  schema: z.ZodType<T>;
}): Promise<{ data: T; providerUsed: "gemini" | "groq"; note?: string }> {
  try {
    const data = await callGeminiStructured({
      model: AI_MODELS.geminiJudge,
      systemInstruction: params.systemInstruction,
      prompt: params.prompt,
      schema: params.schema,
    });
    return { data, providerUsed: "gemini" };
  } catch (geminiErr) {
    const geminiMsg =
      geminiErr instanceof Error ? geminiErr.message : String(geminiErr);

    // Failover to Groq JSON generation if Gemini is unavailable (e.g. 503 / 429)
    const groqRes = await callGroqChat({
      model: AI_MODELS.groqTargetInstruct,
      systemPrompt: `${params.systemInstruction}\n\nCRITICAL: Output ONLY valid raw JSON. No markdown fences, no commentary.`,
      userPrompt: params.prompt,
      temperature: 0.1,
      maxTokens: 2048,
    });

    const data = parseStructuredJson(groqRes.text, params.schema);
    return {
      data,
      providerUsed: "groq",
      note: `Auto-failover to Groq (${AI_MODELS.groqTargetInstruct}) after Gemini error: ${geminiMsg}`,
    };
  }
}

export interface ProviderPingResult {
  provider: "gemini" | "groq";
  model: string;
  status: "connected" | "missing_key" | "error";
  latencyMs: number | null;
  detail: string;
}

export async function pingAllProviders(): Promise<ProviderPingResult[]> {
  const pingGemini = async (): Promise<ProviderPingResult> => {
    const start = Date.now();
    try {
      const reply = await callGeminiText({
        prompt: "Reply with the exact word: READY",
        temperature: 0,
      });
      return {
        provider: "gemini",
        model: AI_MODELS.geminiJudge,
        status: "connected",
        latencyMs: Date.now() - start,
        detail: `Verified response (${reply.slice(0, 32)})`,
      };
    } catch (err) {
      const appErr =
        err instanceof AppAIError
          ? err
          : new AppAIError({
              code: "PROVIDER_ERROR",
              provider: "gemini",
              message: String(err),
            });
      return {
        provider: "gemini",
        model: AI_MODELS.geminiJudge,
        status: appErr.code === "MISSING_KEY" ? "missing_key" : "error",
        latencyMs: null,
        detail: appErr.message,
      };
    }
  };

  const pingGroq = async (): Promise<ProviderPingResult> => {
    let testedModel: string = AI_MODELS.groqTargetFast;
    try {
      const groq = getGroqClient();
      const listRes = await groq.models.list();
      const activeIds = listRes.data
        .map((m) => m.id)
        .filter(
          (id) =>
            !id.includes("whisper") &&
            !id.includes("guard") &&
            !id.includes("orpheus")
        );

      const preferredOrder = [
        AI_MODELS.groqTargetInstruct,
        AI_MODELS.groqTargetFast,
        AI_MODELS.groqReasoning,
      ];
      testedModel =
        preferredOrder.find((id) => activeIds.includes(id)) ??
        activeIds[0] ??
        AI_MODELS.groqTargetFast;

      const res = await callGroqChat({
        systemPrompt: "You are a health check responder.",
        userPrompt: "Reply with the exact word: READY",
        model: testedModel,
        temperature: 0,
        maxTokens: 64,
      });
      return {
        provider: "groq",
        model: testedModel,
        status: "connected",
        latencyMs: res.latencyMs,
        detail: `Verified (${res.text.slice(0, 24)}) • Active chat models: ${activeIds.slice(0, 4).join(", ")}`,
      };
    } catch (err) {
      const appErr =
        err instanceof AppAIError
          ? err
          : new AppAIError({
              code: "PROVIDER_ERROR",
              provider: "groq",
              message: String(err),
            });
      return {
        provider: "groq",
        model: testedModel,
        status: appErr.code === "MISSING_KEY" ? "missing_key" : "error",
        latencyMs: null,
        detail: appErr.message,
      };
    }
  };

  return Promise.all([pingGemini(), pingGroq()]);
}
