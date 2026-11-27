"use client";

import dynamic from "next/dynamic";
import Dice3D from "@/components/ui/Dice3D";

const DungeonScene = dynamic(() => import("@/components/three/DungeonScene"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center">
      <Dice3D size={64} />
    </div>
  ),
});

export default function HeroScene() {
  return (
    <div className="relative h-[280px] w-full sm:h-[340px] lg:h-[420px]">
      <div className="absolute inset-0 rounded-[1.4rem] bg-[radial-gradient(circle_at_50%_45%,rgba(139,124,246,0.18),transparent_60%)]" />
      <div className="absolute inset-0">
        <DungeonScene />
      </div>
      <div className="pointer-events-none absolute inset-x-6 bottom-3 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#6f668c]">
        <span>Seeded world</span>
        <span className="text-gold/70">✦ d20 engine ✦</span>
        <span>Live 3D</span>
      </div>
    </div>
  );
}