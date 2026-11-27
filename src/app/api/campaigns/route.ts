import { NextResponse } from "next/server";
import { z } from "zod";
import { createGame } from "@/lib/rules/engine";
import { getStore } from "@/lib/db/store";
import { getOwnerId } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  heroClass: z.enum(["fighter", "rogue", "mage"]),
  heroName: z.string().trim().max(40).optional(),
  seed: z.string().trim().max(64).optional(),
});

export async function GET() {
  const ownerId = await getOwnerId();
  if (!ownerId) return NextResponse.json({ campaigns: [] });
  const campaigns = await getStore().list(ownerId);
  return NextResponse.json({ campaigns });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }
    const ownerId = await getOwnerId();
    if (!ownerId) return NextResponse.json({ error: "No session" }, { status: 401 });

    const state = createGame(parsed.data);
    await getStore().create(ownerId, state);
    return NextResponse.json({ id: state.id, state }, { status: 201 });
  } catch (error) {
    console.error("create campaign failed", error);
    return NextResponse.json({ error: "Could not create campaign" }, { status: 500 });
  }
}