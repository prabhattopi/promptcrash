export const AI_MODELS = {
  geminiJudge: "gemini-3.5-flash-lite",
  groqAttacker: "openai/gpt-oss-120b",
  groqTargetFast: "openai/gpt-oss-20b",
  groqGuard: "llama-prompt-guard-2-86m",
} as const;

export interface EnvProviderStatus {
  geminiConfigured: boolean;
  groqConfigured: boolean;
  models: typeof AI_MODELS;
}

export function getEnvProviderStatus(): EnvProviderStatus {
  return {
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    groqConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
    models: AI_MODELS,
  };
}
