import { describe, expect, it } from "vitest";
import { createGame, applyAction, heroReachable, getHero, isHeroTurn, enterNextRoom, awardXp } from "./engine";
import { generateRoom, reachableTiles, key } from "./map";
import { mulberry32, hashString } from "./rng";
import type { GameState } from "./types";

const base = { name: "Test Crypt", heroClass: "fighter" as const, seed: "seed-42" };

function fresh(): GameState {
  return createGame(base);
}

function beginCombat(): GameState {
  const r = applyAction(fresh(), { type: "startCombat" });
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

function toHeroTurn(state: GameState): GameState {
  let s = state;
  for (let i = 0; i < 20 && !isHeroTurn(s); i++) {
    const r = applyAction(s, { type: "endTurn" });
    if (!r.ok) break;
    s = r.state;
  }
  return s;
}

describe("deterministic RNG", () => {
  it("is stable for the same seed and counter", () => {
    const a = mulberry32(hashString("abc:1"));
    const b = mulberry32(hashString("abc:1"));
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("produces identical worlds for identical seeds", () => {
    const a = createGame(base);
    const b = createGame(base);
    expect(a.map.tiles).toEqual(b.map.tiles);
    expect(a.party[0].pos).toEqual(b.party[0].pos);
    expect(a.quests[0].title).toEqual(b.quests[0].title);
  });
});

describe("map generation", () => {
  it("always connects the hero spawn to every floor tile", () => {
    for (let i = 0; i < 25; i++) {
      const layout = generateRoom({ seed: `s${i}`, rngCounter: 0 });
      const seen = new Set<string>();
      const queue = [layout.spawn];
      seen.add(key(layout.spawn));
      while (queue.length) {
        const p = queue.shift()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const n = { x: p.x + dx, y: p.y + dy };
          if (n.x < 0 || n.y < 0 || n.x >= layout.map.width || n.y >= layout.map.height) continue;
          const t = layout.map.tiles[n.y * layout.map.width + n.x];
          if ((t === "floor" || t === "door") && !seen.has(key(n))) {
            seen.add(key(n));
            queue.push(n);
          }
        }
      }
      const floors = layout.map.tiles.filter((t) => t === "floor" || t === "door").length;
      expect(seen.size).toBe(floors);
    }
  });
});

describe("movement", () => {
  it("moves to a reachable tile and spends AP in combat", () => {
    let s = fresh();
    const reach = heroReachable(s);
    const dest = [...reach.keys()][0];
    const [x, y] = dest.split(",").map(Number);
    const r = applyAction(s, { type: "move", to: { x, y } });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.party[0].pos).toEqual({ x, y });
      expect(r.state.map.explored.length).toBeGreaterThan(s.map.explored.length);
    }
  });

  it("rejects unreachable destinations", () => {
    const s = fresh();
    const r = applyAction(s, { type: "move", to: { x: 0, y: 0 } });
    expect(r.ok).toBe(false);
  });

  it("rejects movement while it is not the hero's turn", () => {
    let s = beginCombat();
    if (isHeroTurn(s)) {
      const r = applyAction(s, { type: "endTurn" });
      if (r.ok) s = r.state;
    }
    // Find any state where it is not the hero's turn.
    for (let i = 0; i < 10 && isHeroTurn(s); i++) {
      const r = applyAction(s, { type: "endTurn" });
      if (!r.ok) break;
      s = r.state;
    }
    if (!isHeroTurn(s)) {
      const reach = reachableTiles(s.map, getHero(s).pos, 1, new Set());
      const dest = [...reach.keys()][0];
      if (dest) {
        const [x, y] = dest.split(",").map(Number);
        const r = applyAction(s, { type: "move", to: { x, y } });
        expect(r.ok).toBe(false);
      }
    }
  });
});

describe("combat", () => {
  it("starts an encounter with initiative and monsters", () => {
    const s = beginCombat();
    expect(s.phase).toBe("combat");
    expect(s.monsters.length).toBeGreaterThan(0);
    expect(s.order.length).toBe(s.monsters.length + 1);
    expect(s.encounter?.round).toBe(1);
  });

  it("resolves attacks through the engine and never trusts the client", () => {
    let s = toHeroTurn(beginCombat());
    expect(isHeroTurn(s)).toBe(true);
    const hero = getHero(s);
    const target = s.monsters[0];
    // Place the hero next to the target and make the hit certain.
    const spots = [
      { x: target.pos.x + 1, y: target.pos.y },
      { x: target.pos.x - 1, y: target.pos.y },
      { x: target.pos.x, y: target.pos.y + 1 },
      { x: target.pos.x, y: target.pos.y - 1 },
    ];
    const spot = spots.find(
      (p) =>
        p.x > 0 &&
        p.y > 0 &&
        p.x < s.map.width - 1 &&
        p.y < s.map.height - 1 &&
        s.map.tiles[p.y * s.map.width + p.x] !== "wall",
    )!;
    hero.pos = spot;
    hero.attackBonus = 99;
    hero.damage = { count: 1, sides: 100, bonus: 100 };
    hero.ap = 2;
    const before = target.hp;
    const r = applyAction(s, { type: "attack", targetId: target.id });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.monsters[0].hp).toBe(0);
      // Killing the last monster ends the encounter and refreshes AP.
      expect(r.state.party[0].ap).toBe(2);
      expect(before).toBeGreaterThan(0);
      expect(r.state.xp).toBeGreaterThan(0);
    }
  });

  it("rejects attacks out of range", () => {
    let s = toHeroTurn(beginCombat());
    const hero = getHero(s);
    hero.pos = { x: 1, y: 1 };
    const far = s.monsters.find((m) => Math.max(Math.abs(m.pos.x - 1), Math.abs(m.pos.y - 1)) > 2);
    if (far) {
      const r = applyAction(s, { type: "attack", targetId: far.id });
      expect(r.ok).toBe(false);
    }
  });

  it("awards XP and levels the hero at the threshold", () => {
    const s = fresh();
    awardXp(s, 100);
    expect(s.level).toBe(2);
    expect(s.xp).toBe(0);
    expect(getHero(s).maxHp).toBeGreaterThan(14);
  });

  it("can flee an encounter", () => {
    const s = beginCombat();
    const r = applyAction(s, { type: "flee" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.phase).toBe("exploration");
      expect(r.state.monsters).toHaveLength(0);
    }
  });
});

describe("rooms", () => {
  it("generates a new room and moves the party", () => {
    const s = fresh();
    const next = enterNextRoom(s, "The Ember Vault", "Heat shimmers.");
    expect(next.location).toBe("The Ember Vault");
    expect(next.map.tiles).not.toEqual(s.map.tiles);
    expect(next.phase).toBe("exploration");
  });
});