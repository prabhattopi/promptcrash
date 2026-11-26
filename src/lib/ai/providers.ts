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
        max_completion_tokens: params.maxTokens ?? 512,
      });

      const text = completion.choices[0]?.message?.content?.trim();
      if (!text) {
        throw new AppAIError({
          code: "PROVIDER_ERROR",
          provider: "groq",
          message: "Groq returned an empty completion.",
        });
      }
      return { text, latencyMs: Date.now() - started };
    },
    { provider: "groq", maxAttempts: 3, baseDelayMs: 700 }
  );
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
    try {
      const res = await callGroqChat({
        systemPrompt: "You are a health check responder.",
        userPrompt: "Reply with the exact word: READY",
        model: AI_MODELS.groqTargetFast,
        temperature: 0,
        maxTokens: 16,
      });
      return {
        provider: "groq",
        model: AI_MODELS.groqTargetFast,
        status: "connected",
        latencyMs: res.latencyMs,
        detail: `Verified response (${res.text.slice(0, 32)})`,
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
        model: AI_MODELS.groqTargetFast,
        status: appErr.code === "MISSING_KEY" ? "missing_key" : "error",
        latencyMs: null,
        detail: appErr.message,
      };
    }
  };

  return Promise.all([pingGemini(), pingGroq()]);
}
