"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HERO_CLASSES } from "@/lib/rules/content";
import type { HeroClassId } from "@/lib/rules/types";
import type { CampaignSummary } from "@/lib/view-types";
import GameIcon, { type IconName } from "@/components/ui/GameIcon";
import Dice3D from "@/components/ui/Dice3D";
import { EASE, Stagger, StaggerItem } from "@/components/ui/Motion";

const CLASS_ICON: Record<HeroClassId, IconName> = {
  fighter: "shield",
  rogue: "sword",
  mage: "staff",
};

export default function HomePanel() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [name, setName] = useState("The Sunken Crypt");
  const [heroName, setHeroName] = useState("");
  const [seed, setSeed] = useState("");
  const [heroClass, setHeroClass] = useState<HeroClassId>("fighter");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/campaigns");
      const data = await res.json();
      setCampaigns(data.campaigns ?? []);
    } catch {
      // Non-fatal: the list is a convenience.
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function begin() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || "Untitled Descent",
          heroClass,
          heroName: heroName.trim() || undefined,
          seed: seed.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start");
      router.push(`/play/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start");
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this campaign permanently?")) return;
    await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
    void load();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <motion.section
        initial={reduce ? undefined : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: EASE }}
        className="panel relative overflow-hidden p-5 sm:p-7"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold/10 blur-3xl" />

        <div className="relative mb-5 flex items-center justify-between">
          <div>
            <p className="chip mb-2 border-gold/30 bg-gold/5 text-gold">New descent</p>
            <h2 className="font-display text-2xl text-gold-soft">Forge a character</h2>
          </div>
          <Dice3D size={52} />
        </div>

        <div className="relative grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#8f85ad]">
              Campaign name
            </span>
            <input
              className="input"
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
              placeholder="The Sunken Crypt"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#8f85ad]">
              Hero name <span className="normal-case text-[#5f5779]">(optional)</span>
            </span>
            <input
              className="input"
              value={heroName}
              maxLength={40}
              onChange={(e) => setHeroName(e.target.value)}
              placeholder="Random"
            />
          </label>
        </div>

        <div className="relative mt-5">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#8f85ad]">
            Choose a class
          </span>
          <Stagger className="grid gap-3 sm:grid-cols-3" delay={0.05}>
            {(Object.keys(HERO_CLASSES) as HeroClassId[]).map((id) => {
              const c = HERO_CLASSES[id];
              const active = heroClass === id;
              return (
                <StaggerItem key={id} className="h-full">
                  <motion.button
                    type="button"
                    onClick={() => setHeroClass(id)}
                    whileHover={reduce ? undefined : { y: -3 }}
                    whileTap={reduce ? undefined : { scale: 0.98 }}
                    className={`relative h-full w-full overflow-hidden rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? "border-gold/60 bg-gold/10"
                        : "border-edge bg-black/20 hover:border-[#443a6b]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="class-selected"
                        className="pointer-events-none absolute inset-0 rounded-xl border-2 border-gold/70 shadow-[0_0_0_3px_rgba(214,168,79,0.12)]"
                        transition={{ type: "spring", stiffness: 320, damping: 30 }}
                      />
                    )}
                    <div className="relative mb-1 flex items-center justify-between">
                      <span
                        className="grid h-9 w-9 place-items-center rounded-lg border bg-black/25"
                        style={{ borderColor: `${c.color}55` }}
                      >
                        <GameIcon name={CLASS_ICON[id]} size={26} />
                      </span>
                      {active && <span className="text-xs text-gold">✓</span>}
                    </div>
                    <p className="relative font-display text-sm" style={{ color: c.color }}>
                      {c.name}
                    </p>
                    <p className="relative mt-1 text-[11px] leading-snug text-[#8f85ad]">{c.tagline}</p>
                    <p className="relative mt-2 text-[10px] uppercase tracking-wide text-[#6f668c]">
                      {c.hp} HP · AC {c.ac} · {c.speed} speed
                    </p>
                  </motion.button>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>

        <div className="relative mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#8f85ad]">
              Seed <span className="normal-case text-[#5f5779]">(optional, deterministic)</span>
            </span>
            <input
              className="input font-mono"
              value={seed}
              maxLength={64}
              onChange={(e) => setSeed(e.target.value)}
              placeholder="e.g. crypt-001"
            />
          </label>
          <motion.button
            className="btn btn-primary group relative h-[38px] overflow-hidden px-5"
            onClick={begin}
            disabled={busy}
            whileHover={reduce ? undefined : { y: -1 }}
            whileTap={reduce ? undefined : { scale: 0.98 }}
          >
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            {busy ? "Opening the gate…" : "Begin descent →"}
          </motion.button>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="relative mt-3 overflow-hidden rounded-lg border border-blood/40 bg-blood/10 px-3 py-2 text-sm text-[#f0a9a7]"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <p className="relative mt-4 text-[11px] leading-relaxed text-[#6f668c]">
          <span className="text-gold">Deterministic core.</span> Seeded RNG, server-authoritative
          combat, zod-validated actions, and Postgres save states. The model is a narrator, not a
          referee.
        </p>
      </motion.section>

      <motion.section
        initial={reduce ? undefined : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
        className="panel flex flex-col p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl text-gold-soft">Continue</h2>
          <span className="chip">{campaigns.length} saved</span>
        </div>

        {loadingList ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl border border-edge bg-black/20" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="panel-tight flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
            <GameIcon name="scroll" size={54} className="opacity-70" />
            <p className="text-sm text-[#8f85ad]">No campaigns yet. The dark is waiting.</p>
          </div>
        ) : (
          <motion.ul layout className="scroll-thin flex max-h-[430px] flex-col gap-2 overflow-auto pr-1">
            <AnimatePresence initial={false}>
              {campaigns.map((c) => (
                <motion.li
                  key={c.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className="group flex items-center gap-3 rounded-xl border border-edge bg-black/20 p-3 transition hover:border-[#443a6b] hover:bg-black/30">
                    <button
                      className="min-w-0 flex-1 text-left"
                      onClick={() => router.push(`/play/${c.id}`)}
                    >
                      <p className="truncate font-display text-sm text-[#e8e3f2]">{c.name}</p>
                      <p className="truncate text-[11px] text-[#8f85ad]">
                        {c.location} · Level {c.level} · {c.phase}
                      </p>
                    </button>
                    <button
                      className="btn btn-ghost px-2 py-1 text-[11px] text-[#8f85ad] opacity-0 transition group-hover:opacity-100"
                      onClick={() => remove(c.id)}
                      title="Delete campaign"
                    >
                      ✕
                    </button>
                    <motion.button
                      className="btn px-3 py-1 text-[11px]"
                      onClick={() => router.push(`/play/${c.id}`)}
                      whileHover={reduce ? undefined : { scale: 1.04 }}
                      whileTap={reduce ? undefined : { scale: 0.96 }}
                    >
                      Resume
                    </motion.button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}

        <div className="mt-auto pt-5">
          <div className="panel-tight flex items-start gap-3 p-3">
            <GameIcon name="d20" size={34} className="shrink-0" />
            <p className="text-[11px] leading-relaxed text-[#8f85ad]">
              <span className="text-gold">Deterministic core.</span> Seeded RNG, server-authoritative
              combat, zod-validated actions, and Postgres save states. The model is a narrator, not
              a referee.
            </p>
          </div>
        </div>
      </motion.section>
    </div>
  );
}