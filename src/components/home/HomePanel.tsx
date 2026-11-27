"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HERO_CLASSES } from "@/lib/rules/content";
import type { HeroClassId } from "@/lib/rules/types";
import type { CampaignSummary } from "@/lib/view-types";

export default function HomePanel() {
  const router = useRouter();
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
      <section className="panel p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="chip mb-2">New descent</p>
            <h2 className="font-display text-2xl text-gold-soft">Forge a character</h2>
          </div>
          <span className="text-3xl">🎲</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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

        <div className="mt-5">
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#8f85ad]">
            Choose a class
          </span>
          <div className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(HERO_CLASSES) as HeroClassId[]).map((id) => {
              const c = HERO_CLASSES[id];
              const active = heroClass === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setHeroClass(id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-gold/70 bg-gold/10 shadow-[0_0_0_3px_rgba(214,168,79,0.12)]"
                      : "border-edge bg-black/20 hover:border-[#443a6b]"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xl">{c.sprite}</span>
                    {active && <span className="text-xs text-gold">✓</span>}
                  </div>
                  <p className="font-display text-sm" style={{ color: c.color }}>
                    {c.name}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[#8f85ad]">{c.tagline}</p>
                  <p className="mt-2 text-[10px] uppercase tracking-wide text-[#6f668c]">
                    {c.hp} HP · AC {c.ac} · {c.speed} speed
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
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
          <button className="btn btn-primary h-[38px] px-5" onClick={begin} disabled={busy}>
            {busy ? "Opening the gate…" : "Begin descent →"}
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-lg border border-blood/40 bg-blood/10 px-3 py-2 text-sm text-[#f0a9a7]">
            {error}
          </p>
        )}

        <p className="mt-4 text-[11px] leading-relaxed text-[#6f668c]">
          The AI writes the story. The engine rolls the dice. Every hit, miss, and hit point is
          resolved by deterministic TypeScript — the model can never edit your character sheet.
        </p>
      </section>

      <section className="panel flex flex-col p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl text-gold-soft">Continue</h2>
          <span className="chip">{campaigns.length} saved</span>
        </div>

        {loadingList ? (
          <p className="text-sm text-[#8f85ad]">Reading the archives…</p>
        ) : campaigns.length === 0 ? (
          <div className="panel-tight flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
            <span className="text-3xl opacity-60">🕯️</span>
            <p className="text-sm text-[#8f85ad]">No campaigns yet. The dark is waiting.</p>
          </div>
        ) : (
          <ul className="scroll-thin flex max-h-[430px] flex-col gap-2 overflow-auto pr-1">
            {campaigns.map((c) => (
              <li key={c.id}>
                <div className="group flex items-center gap-3 rounded-xl border border-edge bg-black/20 p-3 transition hover:border-[#443a6b]">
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
                  <button
                    className="btn px-3 py-1 text-[11px]"
                    onClick={() => router.push(`/play/${c.id}`)}
                  >
                    Resume
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-5">
          <div className="panel-tight p-3">
            <p className="text-[11px] leading-relaxed text-[#8f85ad]">
              <span className="text-gold">Deterministic core.</span> Seeded RNG, server-authoritative
              combat, zod-validated actions, and Postgres save states. The model is a narrator, not
              a referee.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}