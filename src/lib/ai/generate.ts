import { generateObject, streamText } from "ai";
import { z } from "zod";
import { getModel, getModelCandidates, hasAiProvider } from "./provider";
import { DM_SYSTEM_PROMPT, stateBlock } from "./prompts";
import { ROOM_THEMES, QUEST_TEMPLATES } from "@/lib/rules/content";
import type { GameState, Npc } from "@/lib/rules/types";

const RoomSchema = z.object({
  name: z.string().min(3).max(80),
  description: z.string().min(20).max(700),
  ambience: z.string().min(2).max(80),
  themeId: z.string(),
});

const QuestSchema = z.object({
  title: z.string().min(3).max(80),
  description: z.string().min(15).max(500),
  objectives: z.array(z.string().min(3).max(90)).min(2).max(4),
});

export interface RoomDressing {
  name: string;
  description: string;
  ambience: string;
  themeId: string;
}

export interface QuestDraft {
  title: string;
  description: string;
  objectives: string[];
}

export function narrateTurn(state: GameState, events: string[]) {
  const model = getModel();
  return streamText({
    model,
    system: DM_SYSTEM_PROMPT,
    prompt: `${stateBlock(state)}

The rules engine resolved the player's action. Mechanical events:
${events.map((e) => `- ${e}`).join("\n")}

Narrate the outcome in 2-4 sentences. Do not restate numbers.`,
    temperature: 0.85,
    maxOutputTokens: 320,
  });
}

export function narrateFallback(events: string[]): string {
  const clean = events.filter((e) => !e.startsWith("—"));
  if (clean.length === 0) return "The dark waits, patient as ever.";
  return clean.slice(-3).join(" ");
}

export async function generateRoomDressing(state: GameState): Promise<RoomDressing> {
  const fallbackTheme = ROOM_THEMES[0];
  const fallback: RoomDressing = {
    name: state.location,
    description: fallbackTheme.description,
    ambience: fallbackTheme.ambience,
    themeId: fallbackTheme.id,
  };
  if (!hasAiProvider()) return fallback;

  for (const modelName of getModelCandidates()) {
    try {
      const { object } = await generateObject({
        model: getModel(modelName),
        schema: RoomSchema,
        system: `${DM_SYSTEM_PROMPT}\nYou are designing the next room. Return JSON only.`,
        prompt: `${stateBlock(state)}

Design the next room the party discovers. Choose a themeId from: ${ROOM_THEMES.map(
          (t) => `${t.id} (${t.name})`,
        ).join(", ")}.
The geometry is generated separately by the engine; you only provide the fiction.
Return a name, 2-4 sentence description, a short ambience phrase, and themeId.`,
        temperature: 0.9,
      });

      const theme = ROOM_THEMES.find((t) => t.id === object.themeId) ?? fallbackTheme;
      return {
        name: object.name.trim().slice(0, 80),
        description: object.description.trim().slice(0, 700),
        ambience: object.ambience.trim().slice(0, 80),
        themeId: theme.id,
      };
    } catch {
      // Try the next free model.
    }
  }
  return fallback;
}

export async function generateQuestDraft(state: GameState): Promise<QuestDraft> {
  const t = QUEST_TEMPLATES[state.quests.length % QUEST_TEMPLATES.length];
  const fallback: QuestDraft = {
    title: t.title,
    description: t.description,
    objectives: [...t.objectives],
  };
  if (!hasAiProvider()) return fallback;

  for (const modelName of getModelCandidates()) {
    try {
      const { object } = await generateObject({
        model: getModel(modelName),
        schema: QuestSchema,
        system: `${DM_SYSTEM_PROMPT}\nYou are designing a quest. Return JSON only.`,
        prompt: `${stateBlock(state)}

Invent a new quest that fits the current fiction and the party's level (${state.level}).
Return a title, a 1-2 sentence description, and 2-4 concise objectives.
Objectives must be achievable through play (defeat, explore, talk, reach).`,
        temperature: 0.9,
      });
      const objectives = object.objectives
        .map((o) => o.trim().slice(0, 90))
        .filter((o) => o.length >= 3)
        .slice(0, 4);
      if (objectives.length < 2) continue;
      return {
        title: object.title.trim().slice(0, 80),
        description: object.description.trim().slice(0, 500),
        objectives,
      };
    } catch {
      // Try the next free model.
    }
  }
  return fallback;
}

export function dialogueStream(state: GameState, npc: Npc, message: string) {
  const model = getModel();
  return streamText({
    model,
    system: `${DM_SYSTEM_PROMPT}\nYou are voicing a single NPC. Stay in character. 1-3 sentences.`,
    prompt: `${stateBlock(state)}

NPC: ${npc.name}
Persona: ${npc.persona}
Disposition toward the party: ${npc.disposition}

Player says: "${message}"

Reply in character.`,
    temperature: 0.95,
    maxOutputTokens: 220,
  });
}

export function dialogueFallback(npc: Npc): string {
  return `${npc.name} studies you for a long moment. “Ask your questions. The dark is listening.”`;
}