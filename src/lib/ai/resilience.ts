import { z } from "zod";

export type AIErrorCode =
  | "MISSING_KEY"
  | "INVALID_KEY"
  | "RATE_LIMITED"
  | "TIMEOUT"
  | "SCHEMA_ERROR"
  | "PROVIDER_ERROR";

export class AppAIError extends Error {
  readonly code: AIErrorCode;
  readonly provider: "gemini" | "groq" | "system";
  readonly statusCode: number;
  readonly retryable: boolean;

  constructor(options: {
    message: string;
    code: AIErrorCode;
    provider: "gemini" | "groq" | "system";
    statusCode?: number;
    retryable?: boolean;
  }) {
    super(options.message);
    this.name = "AppAIError";
    this.code = options.code;
    this.provider = options.provider;
    this.statusCode = options.statusCode ?? 500;
    this.retryable = options.retryable ?? false;
  }
}

export function classifyProviderError(
  error: unknown,
  provider: "gemini" | "groq"
): AppAIError {
  if (error instanceof AppAIError) return error;

  const rawMessage =
    error instanceof Error ? error.message : String(error ?? "Unknown error");
  const lower = rawMessage.toLowerCase();

  const status =
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status: unknown }).status === "number"
      ? (error as { status: number }).status
      : undefined;

  if (status === 429 || lower.includes("429") || lower.includes("rate limit") || lower.includes("quota")) {
    return new AppAIError({
      code: "RATE_LIMITED",
      provider,
      statusCode: 429,
      retryable: true,
      message: `${provider.toUpperCase()} rate limit reached (429). Exponential backoff attempted; please wait a few seconds and retry.`,
    });
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("api key") ||
    lower.includes("unauthorized") ||
    lower.includes("invalid_api_key") ||
    lower.includes("permission")
  ) {
    return new AppAIError({
      code: "INVALID_KEY",
      provider,
      statusCode: 401,
      retryable: false,
      message: `${provider.toUpperCase()} API key is invalid or unauthorized. Verify your .env.local key.`,
    });
  }

  if (lower.includes("timeout") || lower.includes("aborted") || status === 408 || status === 504) {
    return new AppAIError({
      code: "TIMEOUT",
      provider,
      statusCode: 504,
      retryable: true,
      message: `${provider.toUpperCase()} request timed out.`,
    });
  }

  if (status && status >= 500) {
    return new AppAIError({
      code: "PROVIDER_ERROR",
      provider,
      statusCode: status,
      retryable: true,
      message: `${provider.toUpperCase()} upstream service error (${status}).`,
    });
  }

  return new AppAIError({
    code: "PROVIDER_ERROR",
    provider,
    statusCode: status ?? 500,
    retryable: false,
    message: `${provider.toUpperCase()} error: ${rawMessage}`,
  });
}

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  provider: "gemini" | "groq";
}

/**
 * Retries transient provider failures (429 rate limits, 5xx, timeouts)
 * using exponential backoff with random jitter. Never retries auth errors.
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 600;

  let lastError: AppAIError | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      const classified = classifyProviderError(err, options.provider);
      lastError = classified;

      if (!classified.retryable || attempt === maxAttempts) {
        throw classified;
      }

      const jitter = Math.floor(Math.random() * 250);
      const waitMs = baseDelayMs * Math.pow(2, attempt - 1) + jitter;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }

  throw (
    lastError ??
    new AppAIError({
      code: "PROVIDER_ERROR",
      provider: options.provider,
      message: "Retry exhausted unexpectedly.",
    })
  );
}

/**
 * Strips accidental markdown code fences from LLM outputs and validates
 * strictly against a Zod schema. Prevents parser crashes on messy AI replies.
 */
export function parseStructuredJson<T>(
  rawText: string,
  schema: z.ZodType<T>
): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    const firstBracket = cleaned.indexOf("[");
    const lastBracket = cleaned.lastIndexOf("]");

    const start =
      firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)
        ? firstBrace
        : firstBracket;
    const end =
      start === firstBrace ? lastBrace : lastBracket;

    if (start === -1 || end === -1 || end <= start) {
      throw new AppAIError({
        code: "SCHEMA_ERROR",
        provider: "system",
        statusCode: 422,
        message: "Model output did not contain valid JSON.",
      });
    }

    try {
      parsed = JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      throw new AppAIError({
        code: "SCHEMA_ERROR",
        provider: "system",
        statusCode: 422,
        message: "Failed to parse extracted JSON payload from model output.",
      });
    }
  }

  const validated = schema.safeParse(parsed);
  if (!validated.success) {
    throw new AppAIError({
      code: "SCHEMA_ERROR",
      provider: "system",
      statusCode: 422,
      message: `Structured JSON failed schema check: ${validated.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`,
    });
  }

  return validated.data;
}
