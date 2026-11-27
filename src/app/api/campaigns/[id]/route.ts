import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { getOwnerId, isUuid } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const ownerId = await getOwnerId(false);
  if (!ownerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const state = await getStore().get(id, ownerId);
  if (!state) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ state });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const ownerId = await getOwnerId(false);
  if (!ownerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const removed = await getStore().remove(id, ownerId);
  if (!removed) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}