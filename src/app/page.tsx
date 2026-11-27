import HomePanel from "@/components/home/HomePanel";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-8 flex flex-col gap-6 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="chip border-gold/40 text-gold">AI Dungeon Master</span>
            <span className="chip">Deterministic rules</span>
          </div>
          <h1 className="font-display text-4xl leading-none text-gold-soft sm:text-6xl">
            Dungeon Master
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#a99fc4] sm:text-base">
            A living dark-fantasy RPG. Rooms, quests, NPCs and combat narration are generated on
            the fly — but every roll, hit point and turn order belongs to the engine.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-right">
          <div className="hidden text-[11px] uppercase leading-relaxed tracking-widest text-[#6f668c] sm:block">
            <p>TypeScript</p>
            <p>React · Canvas</p>
            <p>Vercel AI SDK</p>
            <p>PostgreSQL</p>
          </div>
          <div className="grid h-16 w-16 place-items-center rounded-2xl border border-gold/30 bg-gold/5 text-3xl shadow-[0_0_40px_-12px_rgba(214,168,79,0.5)]">
            🐉
          </div>
        </div>
      </header>

      <HomePanel />

      <footer className="mt-8 flex flex-col gap-2 border-t border-edge/60 pt-4 text-[11px] text-[#5f5779] sm:flex-row sm:items-center sm:justify-between">
        <p>Built with Next.js, Vercel AI SDK, Canvas 2D, Drizzle ORM and PostgreSQL.</p>
        <p>Seeded RNG · server-authoritative combat · zod-validated actions</p>
      </footer>
    </main>
  );
}