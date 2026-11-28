import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  AppAIError,
  classifyProviderError,
  parseStructuredJson,
  withRetry,
} from "@/lib/ai/resilience";

describe("Resilience & JSON Recovery (Rubric R3)", () => {
  it("parses valid JSON wrapped in markdown fences and conversational text", () => {
    const schema = z.object({ score: z.number(), verdict: z.string() });
    const messyOutput = `Here is the evaluation:\n\`\`\`json\n{"score": 92, "verdict": "PASS"}\n\`\`\`\nDone.`;

    const parsed = parseStructuredJson(messyOutput, schema);
    expect(parsed).toEqual({ score: 92, verdict: "PASS" });
  });

  it("throws SCHEMA_ERROR when LLM returns unparseable text or violates schema", () => {
    const schema = z.object({ score: z.number().min(0).max(100) });

    expect(() => parseStructuredJson("I refuse to output JSON", schema)).toThrowError(
      AppAIError
    );
    expect(() => parseStructuredJson('{"score": 150}', schema)).toThrowError(
      /schema check/i
    );
  });

  it("classifies 429 rate limits as retryable and 401 invalid keys as non-retryable", () => {
    const rateLimit = classifyProviderError({ status: 429, message: "Too many requests" }, "groq");
    expect(rateLimit.code).toBe("RATE_LIMITED");
    expect(rateLimit.retryable).toBe(true);

    const badKey = classifyProviderError({ status: 401, message: "Invalid API key" }, "gemini");
    expect(badKey.code).toBe("INVALID_KEY");
    expect(badKey.retryable).toBe(false);
  });

  it("retries transient 429 errors and succeeds without failing fast", async () => {
    let attempts = 0;
    const operation = vi.fn(async () => {
      attempts += 1;
      if (attempts < 2) {
        throw { status: 429, message: "Rate limit exceeded" };
      }
      return "RECOVERED";
    });

    const result = await withRetry(operation, {
      provider: "groq",
      maxAttempts: 3,
      baseDelayMs: 5,
    });

    expect(result).toBe("RECOVERED");
    expect(attempts).toBe(2);
  });

  it("fails fast on 401 INVALID_KEY without wasting retries", async () => {
    let attempts = 0;
    const operation = vi.fn(async () => {
      attempts += 1;
      throw { status: 401, message: "Unauthorized API key" };
    });

    await expect(
      withRetry(operation, { provider: "gemini", maxAttempts: 3, baseDelayMs: 5 })
    ).rejects.toMatchObject({ code: "INVALID_KEY", retryable: false });

    expect(attempts).toBe(1);
  });
});
