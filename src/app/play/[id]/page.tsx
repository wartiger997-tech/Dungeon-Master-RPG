import { notFound } from "next/navigation";
import GameClient from "@/components/game/GameClient";
import { isUuid } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function PlayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  return <GameClient campaignId={id} />;
}