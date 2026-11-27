import HomePanel from "@/components/home/HomePanel";
import HeroScene from "@/components/home/HeroScene";
import GameIcon, { type IconName } from "@/components/ui/GameIcon";
import Dice3D from "@/components/ui/Dice3D";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/Motion";

const PILLARS: { icon: IconName; title: string; body: string; accent: string }[] = [
  {
    icon: "d20",
    title: "Deterministic core",
    body: "Seeded RNG, server-authoritative combat, line of sight and XP. The model never touches the math.",
    accent: "#d6a84f",
  },
  {
    icon: "dragon",
    title: "AI Dungeon Master",
    body: "Streamed narration, generated rooms and quests, and NPCs that stay in character.",
    accent: "#8b7cf6",
  },
  {
    icon: "scroll",
    title: "Persistent chronicle",
    body: "Every campaign is saved to PostgreSQL as a versioned JSONB state, tied to your guest session.",
    accent: "#4f9d7a",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-8 grid items-center gap-8 sm:mb-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <Reveal>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="chip border-gold/40 bg-gold/5 text-gold">
                <GameIcon name="spark" size={13} /> AI Dungeon Master
              </span>
              <span className="chip">
                <GameIcon name="shield" size={13} /> Deterministic rules
              </span>
              <span className="chip border-moss/40 text-moss">Postgres saves</span>
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <h1 className="font-display text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">
              <span className="text-gradient">Dungeon</span>
              <br />
              <span className="text-gold-soft">Master</span>
            </h1>
          </Reveal>

          <Reveal delay={0.12}>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#a99fc4] sm:text-base">
              A living dark-fantasy RPG. Rooms, quests, NPCs and combat narration are generated on
              the fly — but every roll, hit point and turn order belongs to the engine.
            </p>
          </Reveal>

          <Reveal delay={0.18}>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-edge bg-black/25 py-1 pl-1 pr-3">
                <Dice3D size={34} />
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[#8f85ad]">
                  Seeded d20
                </span>
              </div>
              <div className="hidden items-center gap-2 text-[11px] uppercase tracking-widest text-[#6f668c] sm:flex">
                <span>TypeScript</span>
                <span className="text-gold/50">◆</span>
                <span>Canvas 2D</span>
                <span className="text-gold/50">◆</span>
                <span>Vercel AI SDK</span>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1} y={24}>
          <div className="panel relative overflow-hidden p-2">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(214,168,79,0.08),transparent_65%)]" />
            <HeroScene />
          </div>
        </Reveal>
      </header>

      <Stagger className="mb-8 grid gap-3 sm:grid-cols-3" delay={0.06}>
        {PILLARS.map((p) => (
          <StaggerItem key={p.title}>
            <div className="group panel h-full p-4 transition-colors hover:border-[#443a6b]">
              <div
                className="mb-3 grid h-11 w-11 place-items-center rounded-xl border bg-black/25 transition-transform duration-300 group-hover:-translate-y-0.5"
                style={{ borderColor: `${p.accent}55`, boxShadow: `0 8px 24px -14px ${p.accent}` }}
              >
                <GameIcon name={p.icon} size={30} />
              </div>
              <p className="font-display text-base text-[#f0e9d8]">{p.title}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#8f85ad]">{p.body}</p>
            </div>
          </StaggerItem>
        ))}
      </Stagger>

      <HomePanel />

      <footer className="mt-8 flex flex-col gap-2 border-t border-edge/60 pt-4 text-[11px] text-[#5f5779] sm:flex-row sm:items-center sm:justify-between">
        <p>Built with Next.js, Framer Motion, React Three Fiber, Canvas 2D, Drizzle ORM and PostgreSQL.</p>
        <p>Seeded RNG · server-authoritative combat · zod-validated actions</p>
      </footer>
    </main>
  );
}