import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  dialogueFallback,
  dialogueStream,
  generateQuestDraft,
  generateRoomDressing,
  narrateFallback,
  narrateTurn,
} from "@/lib/ai/generate";
import { hasAiProvider } from "@/lib/ai/provider";
import { addNpc, addQuest, enterNextRoom } from "@/lib/rules/engine";
import { getStore } from "@/lib/db/store";
import { getOwnerId, isUuid } from "@/lib/server/session";
import type { QuestObjective } from "@/lib/rules/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const bodySchema = z.object({
  kind: z.enum(["narrate", "room", "quest", "dialogue"]),
  message: z.string().max(600).optional(),
  npcId: z.string().max(80).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

const streamHeaders = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-cache, no-store, no-transform",
  "X-Accel-Buffering": "no",
};

export async function POST(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const ownerId = await getOwnerId(false);
  if (!ownerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const { kind, message, npcId } = parsed.data;
    const store = getStore();
    const state = await store.get(id, ownerId);
    if (!state) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (kind === "narrate") {
      const last = state.log.slice(-4).map((l) => l.text);
      if (!hasAiProvider()) {
        return new Response(narrateFallback(last), { headers: streamHeaders });
      }
      try {
        const result = narrateTurn(state, last);
        return result.toTextStreamResponse({ headers: streamHeaders });
      } catch {
        return new Response(narrateFallback(last), { headers: streamHeaders });
      }
    }

    if (kind === "dialogue") {
      const npc = state.npcs.find((n) => n.id === npcId) ?? state.npcs[0];
      if (!npc) return NextResponse.json({ error: "No NPC available" }, { status: 404 });
      npc.disposition = Math.min(10, npc.disposition + 1);
      await store.save(id, ownerId, state);

      if (!hasAiProvider()) {
        return new Response(dialogueFallback(npc), { headers: streamHeaders });
      }
      try {
        const result = dialogueStream(state, npc, message?.trim() || "Hail.");
        return result.toTextStreamResponse({ headers: streamHeaders });
      } catch {
        return new Response(dialogueFallback(npc), { headers: streamHeaders });
      }
    }

    if (kind === "room") {
      const dressing = await generateRoomDressing(state);
      const next = enterNextRoom(state, dressing.name, dressing.description);
      await store.save(id, ownerId, next);
      return NextResponse.json({ state: next, dressing });
    }

    // kind === "quest"
    const draft = await generateQuestDraft(state);
    const triggers: QuestObjective["trigger"][] = ["combatWon", "explore", "talk", "explore"];
    const quest = {
      title: draft.title,
      description: draft.description,
      rewardXp: 60 + state.level * 20,
      objectives: draft.objectives.map((text, i) => ({
        id: randomUUID(),
        text,
        done: false,
        trigger: triggers[i] ?? "explore",
      })),
    };
    const next = addQuest(state, quest);
    if (!next.npcs.some((n) => n.name === "The Archivist")) {
      // A quest giver is added once, keeping the fiction coherent.
      const withNpc = addNpc(next, {
        name: "The Archivist",
        persona: "A meticulous keeper of maps and debts. Speaks in precise, dry sentences.",
      });
      await store.save(id, ownerId, withNpc);
      return NextResponse.json({ state: withNpc, quest: withNpc.quests[withNpc.quests.length - 1] });
    }
    await store.save(id, ownerId, next);
    return NextResponse.json({ state: next, quest: next.quests[next.quests.length - 1] });
  } catch (error) {
    console.error("ai request failed", error);
    return NextResponse.json({ error: "The Dungeon Master is unavailable" }, { status: 500 });
  }
}