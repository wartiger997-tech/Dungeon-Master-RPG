import { NextResponse } from "next/server";
import { z } from "zod";
import { applyAction } from "@/lib/rules/engine";
import { getStore } from "@/lib/db/store";
import { getOwnerId, isUuid } from "@/lib/server/session";
import type { GameAction } from "@/lib/rules/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const actionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("move"),
    to: z.object({ x: z.number().int().min(0).max(200), y: z.number().int().min(0).max(200) }),
  }),
  z.object({ type: z.literal("attack"), targetId: z.string().min(1).max(80) }),
  z.object({ type: z.literal("endTurn") }),
  z.object({ type: z.literal("interact"), targetId: z.string().max(80).optional() }),
  z.object({ type: z.literal("rest") }),
  z.object({ type: z.literal("startCombat"), templateId: z.string().max(40).optional() }),
  z.object({ type: z.literal("flee") }),
]);

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const ownerId = await getOwnerId(false);
  if (!ownerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid action" },
        { status: 400 },
      );
    }

    const store = getStore();
    const state = await store.get(id, ownerId);
    if (!state) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const result = applyAction(state, parsed.data as GameAction);
    if (!result.ok) {
      return NextResponse.json({ error: result.error, state }, { status: 422 });
    }

    await store.save(id, ownerId, result.state);
    return NextResponse.json({ state: result.state, events: result.events });
  } catch (error) {
    console.error("action failed", error);
    return NextResponse.json({ error: "Action failed" }, { status: 500 });
  }
}