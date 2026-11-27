import { createOpenAI } from "@ai-sdk/openai";

export const AI_MODEL = process.env.AI_MODEL?.trim() || "gpt-4o-mini";

export function hasAiProvider(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY);
}

/**
 * OpenRouter and OpenAI share the OpenAI wire format. We use one provider
 * factory and switch the base URL, so the app runs with either key.
 */
export function getModel() {
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  const apiKey = openRouterKey || openAiKey;
  if (!apiKey) throw new Error("No AI provider configured");

  const provider = createOpenAI({
    apiKey,
    ...(openRouterKey
      ? {
          baseURL: "https://openrouter.ai/api/v1",
          headers: {
            "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
            "X-Title": "Dungeon Master RPG",
          },
        }
      : {}),
  });

  // OpenRouter model ids are namespaced (e.g. openai/gpt-4o-mini).
  // The direct OpenAI provider expects the bare model name.
  const modelName = openRouterKey ? AI_MODEL : AI_MODEL.replace(/^[^/]+\//, "");
  return provider(modelName);
}