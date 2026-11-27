import { createOpenAI } from "@ai-sdk/openai";

/** Free OpenRouter model, verified with structured outputs. */
export const DEFAULT_FREE_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free";

/** Tried in order if the primary free model is rate-limited or unavailable. */
const FREE_MODEL_FALLBACKS = [
  DEFAULT_FREE_MODEL,
  "openrouter/free",
  "nvidia/nemotron-3.5-lightning:free",
];

const isFreeModel = (model: string) => model === "openrouter/free" || model.endsWith(":free");

export function hasAiProvider(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY?.trim());
}

/** Free-tier only: any non-free AI_MODEL is ignored. */
export function getConfiguredModel(): string {
  const raw = process.env.AI_MODEL?.trim();
  if (!raw) return DEFAULT_FREE_MODEL;
  if (isFreeModel(raw)) return raw;
  console.warn(
    `[ai] AI_MODEL="${raw}" is not a free OpenRouter model; using ${DEFAULT_FREE_MODEL}.`,
  );
  return DEFAULT_FREE_MODEL;
}

export function getModelCandidates(): string[] {
  return [...new Set([getConfiguredModel(), ...FREE_MODEL_FALLBACKS])];
}

export function getModel(modelName: string = getConfiguredModel()) {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is required (free-tier only)");
  if (!isFreeModel(modelName)) {
    throw new Error(`Refusing non-free model: ${modelName}`);
  }

  const provider = createOpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    headers: {
      "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
      "X-Title": "Dungeon Master RPG",
    },
  });

  return provider(modelName);
}