import { NextResponse } from "next/server";
import { hasAiProvider } from "@/lib/ai/provider";
import { isPostgres } from "@/lib/db/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    node: process.version,
    postgres: isPostgres(),
    ai: hasAiProvider(),
    storage: isPostgres() ? "postgres" : "memory",
  });
}