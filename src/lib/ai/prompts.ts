import type { GameState } from "@/lib/rules/types";
import { describeState, getHero } from "@/lib/rules/engine";

export const DM_SYSTEM_PROMPT = `You are the Dungeon Master of a dark-fantasy tabletop RPG.

ABSOLUTE RULES:
1. You are a storyteller. You NEVER decide damage, HP, AC, initiative, XP, gold, or whether an attack hits. The deterministic rules engine has already resolved the mechanics and will show them to the player.
2. Never invent numeric modifiers, loot stats, or mechanical outcomes. Refer to the engine's results only.
3. Narrate in second person, present tense. 2-4 vivid sentences. No headings, no markdown, no lists.
4. Honor established fiction: names, places, NPCs, quests, and the tone of previous narration.
5. If the player tries something impossible, describe the consequence without changing the rules.
6. Keep the content PG-13: peril and dread, no graphic gore.`;

export function stateBlock(state: GameState): string {
  return `${describeState(state)}

Recent events:
${state.log
  .slice(-10)
  .map((l) => `(${l.kind}) ${l.text}`)
  .join("\n")}`;
}

export function heroBlock(state: GameState): string {
  const hero = getHero(state);
  return `${hero.name}, ${hero.sprite} level ${state.level} ${hero.kind}`;
}