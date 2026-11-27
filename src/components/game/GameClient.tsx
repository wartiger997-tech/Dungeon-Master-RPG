"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import GameCanvas from "./GameCanvas";
import GameSidebar, { type SidebarTab } from "./GameSidebar";
import GameIcon from "@/components/ui/GameIcon";
import Dice3D from "@/components/ui/Dice3D";
import { EASE } from "@/components/ui/Motion";
import {
  activeCombatant,
  attackableTargets,
  getHero,
  heroReachable,
  isHeroTurn,
} from "@/lib/rules/engine";
import type { GameAction, GameState, Vec } from "@/lib/rules/types";
import type { ActionResponse } from "@/lib/view-types";

async function streamText(
  url: string,
  body: unknown,
  onDelta: (delta: string) => void,
): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) throw new Error("The Dungeon Master is unavailable.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("");
    buffer = parts.pop() ?? "";
    for (const part of parts) onDelta(part);
  }
  if (buffer) onDelta(buffer);
}

export default function GameClient({ campaignId }: { campaignId: string }) {
  const [state, setState] = useState<GameState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [narration, setNarration] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [dmEnabled, setDmEnabled] = useState(true);
  const [tab, setTab] = useState<SidebarTab>("quests");
  const [dialogue, setDialogue] = useState<{ who: string; text: string }[]>([]);
  const [dialogueInput, setDialogueInput] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/campaigns/${campaignId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load campaign");
        if (alive) {
          setState(data.state);
          setNarration(
            [...data.state.log].reverse().find((l: { kind: string }) => l.kind === "narration")?.text ??
              "The dark waits.",
          );
        }
      } catch (e) {
        if (alive) setLoadError(e instanceof Error ? e.message : "Could not load campaign");
      }
    })();
    return () => {
      alive = false;
    };
  }, [campaignId]);

  const reachable = useMemo(
    () => (state ? heroReachable(state) : new Map<string, number>()),
    [state],
  );
  const attackable = useMemo(() => {
    if (!state) return new Set<string>();
    return new Set(attackableTargets(state).map((m) => `${m.pos.x},${m.pos.y}`));
  }, [state]);

  const hero = state ? getHero(state) : null;
  const heroTurn = state ? isHeroTurn(state) : false;
  const canAct = Boolean(state && (state.phase === "exploration" || heroTurn) && !busy && !streaming);
  const active = state ? activeCombatant(state) : undefined;

  const narrate = useCallback(async () => {
    setStreaming(true);
    setNarration("");
    try {
      await streamText(`/api/campaigns/${campaignId}/ai`, { kind: "narrate" }, (d) =>
        setNarration((prev) => prev + d),
      );
    } catch {
      setNarration("The Dungeon Master is silent. The engine remembers everything.");
    } finally {
      setStreaming(false);
    }
  }, [campaignId]);

  const sendAction = useCallback(
    async (action: GameAction, options?: { silent?: boolean }) => {
      if (!state || busy) return false;
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/campaigns/${campaignId}/action`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action),
        });
        const data: ActionResponse = await res.json();
        if (!res.ok) {
          if (data.state) setState(data.state);
          throw new Error(data.error || "Action rejected");
        }
        if (data.state) {
          setState(data.state);
          setSavedAt(Date.now());
        }
        if (!options?.silent && dmEnabled && action.type !== "move") {
          void narrate();
        }
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Action failed");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [state, busy, campaignId, dmEnabled, narrate],
  );

  const onTileClick = useCallback(
    (p: Vec) => {
      if (!state || !canAct) return;
      const k = `${p.x},${p.y}`;
      const monster = state.monsters.find(
        (m) => m.hp > 0 && m.pos.x === p.x && m.pos.y === p.y,
      );
      if (monster && attackable.has(k)) {
        void sendAction({ type: "attack", targetId: monster.id });
        return;
      }
      if (reachable.has(k)) {
        void sendAction({ type: "move", to: p }, { silent: true });
        return;
      }
      if (monster) setError("Out of range or line of sight is blocked.");
    },
    [state, canAct, attackable, reachable, sendAction],
  );

  async function newRoom() {
    if (!state || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "room" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not generate a room");
      setState(data.state);
      setNarration(data.dressing?.description ?? "A new chamber opens before you.");
      setSavedAt(Date.now());
      setTab("quests");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate a room");
    } finally {
      setBusy(false);
    }
  }

  async function newQuest() {
    if (!state || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "quest" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not generate a quest");
      setState(data.state);
      setTab("quests");
      setNarration(data.quest?.description ?? "A new quest is posted.");
      setSavedAt(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate a quest");
    } finally {
      setBusy(false);
    }
  }

  async function talk() {
    if (!state || busy || !dialogueInput.trim()) return;
    const npc = state.npcs[0];
    const message = dialogueInput.trim();
    setDialogueInput("");
    setBusy(true);
    setDialogue((d) => [...d, { who: "You", text: message }]);
    try {
      await streamText(
        `/api/campaigns/${campaignId}/ai`,
        { kind: "dialogue", message, npcId: npc?.id },
        (delta) =>
          setDialogue((d) => {
            const last = d[d.length - 1];
            if (last && last.who === npc?.name) {
              return [...d.slice(0, -1), { ...last, text: last.text + delta }];
            }
            return [...d, { who: npc?.name ?? "The Stranger", text: delta }];
          }),
      );
      if (npc) {
        setState((s) =>
          s
            ? {
                ...s,
                npcs: s.npcs.map((n) =>
                  n.id === npc.id ? { ...n, disposition: Math.min(10, n.disposition + 1) } : n,
                ),
              }
            : s,
        );
      }
    } catch {
      setDialogue((d) => [...d, { who: npc?.name ?? "The Stranger", text: "…" }]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (!state) return;
      if (e.code === "Space" && state.phase === "combat" && canAct) {
        e.preventDefault();
        void sendAction({ type: "endTurn" });
      }
      if (e.key.toLowerCase() === "r" && state.phase === "exploration" && canAct) {
        void sendAction({ type: "rest" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, canAct, sendAction]);

  if (loadError) {
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <div className="panel max-w-md p-8 text-center">
          <p className="text-4xl">🕯️</p>
          <h1 className="mt-3 font-display text-2xl text-gold-soft">The gate is sealed</h1>
          <p className="mt-2 text-sm text-[#8f85ad]">{loadError}</p>
          <Link className="btn btn-primary mt-5" href="/">
            Return to the entrance
          </Link>
        </div>
      </main>
    );
  }

  if (!state || !hero) {
    return (
      <main className="grid min-h-screen place-items-center">
        <div className="flex items-center gap-3 text-sm text-[#8f85ad]">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold border-t-transparent" />
          Lighting the torches…
        </div>
      </main>
    );
  }

  const inCombat = state.phase === "combat";
  const myTurn = inCombat && heroTurn;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1500px] flex-col gap-3 p-3 sm:p-4">
      <motion.header
        initial={reduce ? undefined : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="panel flex flex-wrap items-center gap-3 px-3 py-2.5"
      >
        <Link href="/" className="btn btn-ghost px-2 py-1 text-base" title="Back to menu">
          ←
        </Link>
        <Dice3D size={38} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-lg leading-tight text-gold-soft sm:text-xl">
            {state.name}
          </h1>
          <p className="truncate text-[11px] text-[#8f85ad]">
            {state.location} · Level {state.level} {hero.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="chip">
            <GameIcon name={inCombat ? "sword" : "spark"} size={13} />
            {inCombat ? `Round ${state.encounter?.round ?? 1}` : "Exploration"}
          </span>
          <span className="chip border-moss/40 text-moss">
            <GameIcon name="scroll" size={13} />
            {savedAt ? "Saved" : "Synced"}
          </span>
          <motion.button
            className={`btn px-2 py-1 text-[11px] ${dmEnabled ? "border-gold/50 text-gold" : ""}`}
            onClick={() => setDmEnabled((v) => !v)}
            title="Toggle automatic AI narration after actions"
            whileTap={reduce ? undefined : { scale: 0.96 }}
          >
            DM {dmEnabled ? "on" : "off"}
          </motion.button>
        </div>
      </motion.header>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
        <motion.aside
          initial={reduce ? undefined : { opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
          className="order-2 min-h-0 lg:order-1 lg:h-[calc(100vh-7.5rem)]"
        >
          <GameSidebar
            state={state}
            tab={tab}
            onTab={setTab}
            dialogue={dialogue}
            input={dialogueInput}
            onInput={setDialogueInput}
            onTalk={talk}
            busy={busy || streaming}
          />
        </motion.aside>

        <motion.section
          initial={reduce ? undefined : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.04, ease: EASE }}
          className="order-1 flex min-h-0 flex-col gap-3 lg:order-2"
        >
          <div className="panel p-2.5 sm:p-3">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {inCombat ? (
                <>
                  <span
                    className={`chip ${
                      myTurn ? "border-gold/60 text-gold" : "border-blood/40 text-[#f0a9a7]"
                    }`}
                  >
                    <GameIcon name={myTurn ? "spark" : "skull"} size={13} />
                    {myTurn ? "Your turn" : `${active?.name ?? "Enemy"} acting`}
                  </span>
                  <span className="chip">AP {hero.ap}</span>
                  <motion.button
                    className="btn btn-primary ml-auto"
                    disabled={!canAct}
                    onClick={() => sendAction({ type: "endTurn" })}
                    whileHover={reduce ? undefined : { y: -1 }}
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                  >
                    End turn <span className="opacity-60">(space)</span>
                  </motion.button>
                  <motion.button
                    className="btn btn-danger"
                    disabled={!canAct}
                    onClick={() => sendAction({ type: "flee" })}
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                  >
                    Flee
                  </motion.button>
                </>
              ) : (
                <>
                  <span className="chip border-moss/40 text-moss">
                    <GameIcon name="heart" size={13} /> Safe for now
                  </span>
                  <motion.button
                    className="btn ml-auto"
                    disabled={!canAct}
                    onClick={() => sendAction({ type: "rest" })}
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                  >
                    <GameIcon name="potion" size={15} /> Rest <span className="opacity-60">(R)</span>
                  </motion.button>
                  <motion.button
                    className="btn"
                    disabled={!canAct}
                    onClick={newRoom}
                    title="Generate the next room with the AI"
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                  >
                    <GameIcon name="scroll" size={15} /> New room
                  </motion.button>
                  <motion.button
                    className="btn"
                    disabled={!canAct}
                    onClick={newQuest}
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                  >
                    <GameIcon name="spark" size={15} /> New quest
                  </motion.button>
                  <motion.button
                    className="btn btn-danger"
                    disabled={!canAct}
                    onClick={() => sendAction({ type: "startCombat" })}
                    whileHover={reduce ? undefined : { y: -1 }}
                    whileTap={reduce ? undefined : { scale: 0.97 }}
                  >
                    <GameIcon name="sword" size={15} /> Start encounter
                  </motion.button>
                </>
              )}
            </div>

            <motion.div
              initial={reduce ? undefined : { opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="relative"
            >
              <GameCanvas
                state={state}
                reachable={reachable}
                attackable={attackable}
                onTileClick={onTileClick}
                disabled={!canAct}
              />
              <div className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_60px_rgba(0,0,0,0.55)]" />
            </motion.div>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-[#6f668c]">
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-sm bg-[#191527] ring-1 ring-[#3a3158]" />
                floor
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-sm bg-[#2c2544]" />
                wall
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-sm bg-[#a86a22]" />
                door
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-sm bg-blue-400/40" />
                reachable
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-sm bg-blood/50" />
                target
              </span>
              <span className="ml-auto hidden sm:inline">
                Click a highlighted tile to move · click a marked enemy to attack
              </span>
            </div>
          </div>

          <motion.div
            layout
            className="panel flex min-h-[120px] flex-col p-3"
            transition={{ layout: { duration: 0.3, ease: EASE } }}
          >
            <div className="mb-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GameIcon name="dragon" size={24} />
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[#8f85ad]">
                  Dungeon Master
                </p>
                <AnimatePresence>
                  {streaming && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="chip border-gold/40 text-gold"
                    >
                      speaking
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              <motion.button
                className="btn btn-ghost px-2 py-0.5 text-[10px]"
                onClick={() => void narrate()}
                disabled={streaming}
                whileTap={reduce ? undefined : { scale: 0.96 }}
              >
                {streaming ? "…" : "Narrate again"}
              </motion.button>
            </div>
            <motion.p
              layout
              className={`scroll-thin max-h-28 overflow-auto whitespace-pre-wrap text-[13px] leading-relaxed text-[#d9c9a3] ${
                streaming ? "stream-caret" : ""
              }`}
            >
              {narration || "The dark waits, patient as ever."}
            </motion.p>
          </motion.div>
        </motion.section>
      </div>

      <AnimatePresence>
        {error && (
          <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="pointer-events-auto flex items-center gap-3 rounded-xl border border-blood/50 bg-[#1a0f16]/95 px-4 py-2.5 text-sm text-[#f0a9a7] shadow-2xl backdrop-blur"
            >
              <GameIcon name="skull" size={20} />
              <span>{error}</span>
              <button className="text-[#8f85ad] hover:text-white" onClick={() => setError(null)}>
                ✕
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state.phase === "defeat" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-6 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              className="panel max-w-md p-8 text-center"
            >
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl border border-blood/30 bg-blood/10">
                <GameIcon name="skull" size={58} />
              </div>
              <h2 className="mt-4 font-display text-3xl text-[#f0a9a7]">The dark takes you</h2>
              <p className="mt-2 text-sm text-[#8f85ad]">
                Your story ends here — but the dice remember. Begin again with a new seed.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <Link className="btn btn-primary" href="/">
                  New descent
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}