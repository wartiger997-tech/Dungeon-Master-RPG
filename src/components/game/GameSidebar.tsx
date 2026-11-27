"use client";

import type { GameState, LogKind } from "@/lib/rules/types";
import { HERO_CLASSES } from "@/lib/rules/content";

export type SidebarTab = "quests" | "npc" | "log";

interface Props {
  state: GameState;
  tab: SidebarTab;
  onTab: (tab: SidebarTab) => void;
  dialogue: { who: string; text: string }[];
  input: string;
  onInput: (v: string) => void;
  onTalk: () => void;
  busy: boolean;
}

const LOG_COLORS: Record<LogKind, string> = {
  system: "text-[#8f85ad]",
  combat: "text-[#f0a9a7]",
  narration: "text-[#d9c9a3]",
  quest: "text-gold",
  dialogue: "text-[#b9a7ff]",
  error: "text-blood",
};

export function PartyPanel({ state }: { state: GameState }) {
  const hero = state.party[0];
  const cls = HERO_CLASSES[state.heroClass ?? "fighter"];
  const hpPct = Math.max(0, (hero.hp / hero.maxHp) * 100);
  const xpPct = Math.min(100, (state.xp / state.xpNext) * 100);

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-[#6f668c]">
          The party
        </span>
        <span className="chip">{state.phase}</span>
      </div>

      <div className="flex items-center gap-3">
        <div
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border text-xl"
          style={{ borderColor: `${cls.color}66`, background: `${cls.color}14` }}
        >
          {hero.sprite}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base text-[#f0e9d8]">{hero.name}</p>
          <p className="text-[11px] text-[#8f85ad]">
            Level {state.level} {cls.name}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-[#6f668c]">AC</p>
          <p className="font-display text-lg leading-none text-gold-soft">{hero.ac}</p>
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="text-[#8f85ad]">Hit points</span>
          <span className="font-semibold text-[#e8e3f2]">
            {hero.hp} / {hero.maxHp}
          </span>
        </div>
        <div className="hp-track">
          <div className="hp-fill hero" style={{ width: `${hpPct}%` }} />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="panel-tight py-1.5">
          <p className="text-[9px] uppercase tracking-wider text-[#6f668c]">AP</p>
          <p className="text-sm font-semibold text-[#e8e3f2]">
            {hero.ap}/{hero.maxAp}
          </p>
        </div>
        <div className="panel-tight py-1.5">
          <p className="text-[9px] uppercase tracking-wider text-[#6f668c]">Speed</p>
          <p className="text-sm font-semibold text-[#e8e3f2]">{hero.speed}</p>
        </div>
        <div className="panel-tight py-1.5">
          <p className="text-[9px] uppercase tracking-wider text-[#6f668c]">Gold</p>
          <p className="text-sm font-semibold text-gold">{state.gold}</p>
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="text-[#8f85ad]">Experience</span>
          <span className="text-[#b9a7ff]">
            {state.xp} / {state.xpNext}
          </span>
        </div>
        <div className="hp-track">
          <div className="xp-fill" style={{ width: `${xpPct}%` }} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1">
        <span className="chip">🗡️ +{hero.attackBonus}</span>
        <span className="chip">
          🎲 {hero.damage.count}d{hero.damage.sides}+{hero.damage.bonus}
        </span>
        <span className="chip">◎ range {hero.range}</span>
        {hero.conditions.map((c) => (
          <span key={c.id} className="chip border-blood/50 text-[#f0a9a7]">
            {c.id} {c.turns}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function GameSidebar({
  state,
  tab,
  onTab,
  dialogue,
  input,
  onInput,
  onTalk,
  busy,
}: Props) {
  const active = state.order[state.turnIndex];
  const activeName =
    [...state.party, ...state.monsters].find((c) => c.id === active)?.name ?? "—";

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <PartyPanel state={state} />

      <div className="panel flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex border-b border-edge">
          {(
            [
              ["quests", `Quests (${state.quests.filter((q) => q.status === "active").length})`],
              ["npc", "NPCs"],
              ["log", "Chronicle"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => onTab(id)}
              className={`flex-1 px-2 py-2.5 text-[11px] font-semibold uppercase tracking-wider transition ${
                tab === id
                  ? "border-b-2 border-gold text-gold-soft"
                  : "text-[#6f668c] hover:text-[#a99fc4]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="scroll-thin min-h-0 flex-1 overflow-auto p-3">
          {tab === "quests" && (
            <div className="flex flex-col gap-3">
              {state.quests.map((q) => (
                <div key={q.id} className="panel-tight p-3">
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <p className="font-display text-sm text-gold-soft">{q.title}</p>
                    <span
                      className={`chip ${
                        q.status === "complete"
                          ? "border-moss/50 text-moss"
                          : q.status === "failed"
                            ? "border-blood/50 text-[#f0a9a7]"
                            : ""
                      }`}
                    >
                      {q.status}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#8f85ad]">{q.description}</p>
                  <ul className="mt-2 flex flex-col gap-1">
                    {q.objectives.map((o) => (
                      <li key={o.id} className="flex items-start gap-2 text-[11px]">
                        <span className={o.done ? "text-moss" : "text-[#5f5779]"}>
                          {o.done ? "☑" : "☐"}
                        </span>
                        <span className={o.done ? "text-[#6f668c] line-through" : "text-[#b9b0cc]"}>
                          {o.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[10px] uppercase tracking-wider text-[#6f668c]">
                    Reward {q.rewardXp} XP
                  </p>
                </div>
              ))}
              {state.quests.length === 0 && (
                <p className="text-sm text-[#8f85ad]">No quests yet. Ask the Dungeon Master.</p>
              )}
            </div>
          )}

          {tab === "npc" && (
            <div className="flex flex-col gap-3">
              {state.npcs.map((npc) => (
                <div key={npc.id} className="panel-tight p-3">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-sm text-[#d9c9a3]">{npc.name}</p>
                    <span className="text-[10px] text-[#8f85ad]">
                      {"♥".repeat(Math.max(0, Math.min(5, npc.disposition))) || "—"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#8f85ad]">{npc.persona}</p>
                </div>
              ))}

              <div className="panel-tight p-2">
                <div className="scroll-thin mb-2 flex max-h-40 flex-col gap-2 overflow-auto">
                  {dialogue.length === 0 && (
                    <p className="p-1 text-[11px] text-[#6f668c]">
                      Speak to someone. The dark is listening.
                    </p>
                  )}
                  {dialogue.map((d, i) => (
                    <p key={i} className="text-[11px] leading-relaxed">
                      <span className="text-[#b9a7ff]">{d.who}: </span>
                      <span className="text-[#b9b0cc]">{d.text}</span>
                    </p>
                  ))}
                </div>
                <div className="flex gap-1">
                  <input
                    className="input py-1.5 text-[11px]"
                    placeholder="Say something…"
                    value={input}
                    maxLength={600}
                    onChange={(e) => onInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !busy) onTalk();
                    }}
                  />
                  <button className="btn px-2 py-1 text-[11px]" onClick={onTalk} disabled={busy}>
                    ➤
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "log" && (
            <div className="flex flex-col gap-2">
              {state.phase === "combat" && (
                <p className="chip w-fit border-gold/40 text-gold">Active: {activeName}</p>
              )}
              {[...state.log].reverse().map((l) => (
                <p key={l.id} className={`text-[11px] leading-relaxed ${LOG_COLORS[l.kind]}`}>
                  <span className="mr-1 text-[#4e4767]">
                    {l.round > 0 ? `R${l.round}` : "•"}
                  </span>
                  {l.text}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}