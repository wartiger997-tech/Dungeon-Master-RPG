import {
  BESTIARY,
  HERO_CLASSES,
  HERO_NAMES,
  NPC_NAMES,
  QUEST_TEMPLATES,
  ROOM_THEMES,
  makeHero,
  makeMonster,
} from "./content";
import { d20, formatDamage, rollDamage } from "./dice";
import {
  chebyshev,
  findPath,
  generateRoom,
  hasLineOfSight,
  isFree,
  key,
  occupiedBy,
  reachableTiles,
  revealAround,
  samePos,
} from "./map";
import { nextRandom, pick, randInt } from "./rng";
import type {
  ActionResult,
  Combatant,
  CreateGameInput,
  GameAction,
  GameState,
  LogKind,
  Quest,
  Vec,
} from "./types";

let idCounter = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${idCounter++}`;

const clone = <T>(value: T): T => structuredClone(value);

export function addLog(state: GameState, kind: LogKind, text: string): void {
  state.log.push({
    id: uid("log"),
    round: state.encounter?.round ?? 0,
    kind,
    text,
    at: Date.now(),
  });
  if (state.log.length > 160) state.log = state.log.slice(-160);
}

export function getHero(state: GameState): Combatant {
  return state.party[0];
}

export function allCombatants(state: GameState): Combatant[] {
  return [...state.party, ...state.monsters];
}

export function activeCombatant(state: GameState): Combatant | undefined {
  if (state.phase !== "combat") return undefined;
  const id = state.order[state.turnIndex];
  return allCombatants(state).find((c) => c.id === id && c.hp > 0);
}

export function isHeroTurn(state: GameState): boolean {
  return activeCombatant(state)?.kind === "hero";
}

export function createGame(input: CreateGameInput): GameState {
  const seed = input.seed?.trim() || uid("seed");
  const host = { seed, rngCounter: 0 };
  const layout = generateRoom(host);
  const heroName = input.heroName?.trim() || pick(host, HERO_NAMES);
  const hero = makeHero(input.heroClass, heroName, layout.spawn);
  const theme = pick(host, ROOM_THEMES);
  const questTemplate = pick(host, QUEST_TEMPLATES);
  const npcName = pick(host, NPC_NAMES);

  const quest: Quest = {
    id: uid("quest"),
    title: questTemplate.title,
    description: questTemplate.description,
    status: "active",
    rewardXp: 75,
    objectives: [
      { id: uid("obj"), text: questTemplate.objectives[0], done: false, trigger: "combatWon" },
      { id: uid("obj"), text: questTemplate.objectives[1], done: false, trigger: "explore" },
    ],
  };

  const state: GameState = {
    version: 1,
    id: globalThis.crypto.randomUUID(),
    seed,
    rngCounter: host.rngCounter,
    name: input.name.trim().slice(0, 80) || "Untitled Descent",
    heroClass: input.heroClass,
    level: 1,
    xp: 0,
    xpNext: 100,
    gold: 0,
    phase: "exploration",
    location: theme.name,
    map: layout.map,
    party: [hero],
    monsters: [],
    encounter: null,
    quests: [quest],
    npcs: [
      {
        id: uid("npc"),
        name: npcName,
        persona:
          "A weary but kind guide who knows more about these halls than they let on. Speaks in short, careful sentences.",
        disposition: 0,
      },
    ],
    log: [],
    order: [],
    turnIndex: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  addLog(state, "narration", theme.description);
  addLog(
    state,
    "system",
    `${hero.name} the ${HERO_CLASSES[input.heroClass].name} enters ${theme.name}. Move with the map, or begin an encounter.`,
  );
  addLog(state, "quest", `New quest: ${quest.title} — ${quest.description}`);
  return state;
}

export function heroReachable(state: GameState): Map<string, number> {
  const hero = getHero(state);
  if (hero.hp <= 0) return new Map();
  const blocked = new Set(
    allCombatants(state)
      .filter((c) => c.hp > 0 && c.id !== hero.id)
      .map((c) => key(c.pos)),
  );
  return reachableTiles(state.map, hero.pos, hero.speed, blocked);
}

export function attackableTargets(state: GameState): Combatant[] {
  const hero = getHero(state);
  if (hero.hp <= 0 || hero.ap <= 0) return [];
  return state.monsters.filter(
    (m) =>
      m.hp > 0 &&
      chebyshev(hero.pos, m.pos) <= hero.range &&
      hasLineOfSight(state.map, hero.pos, m.pos),
  );
}

export function applyAction(current: GameState, action: GameAction): ActionResult {
  const state = clone(current);
  const events: string[] = [];
  const hero = getHero(state);

  const fail = (error: string): ActionResult => ({ ok: false, error });

  if (state.phase === "defeat") return fail("The party has fallen. Start a new descent.");

  switch (action.type) {
    case "move": {
      if (!Number.isInteger(action.to.x) || !Number.isInteger(action.to.y)) {
        return fail("Invalid destination.");
      }
      if (state.phase === "combat" && !isHeroTurn(state)) {
        return fail("Wait for your turn.");
      }
      if (state.phase === "combat" && hero.ap <= 0) return fail("No action points left.");
      if (samePos(hero.pos, action.to)) return fail("Already there.");

      const blocked = new Set(
        allCombatants(state)
          .filter((c) => c.hp > 0 && c.id !== hero.id)
          .map((c) => key(c.pos)),
      );
      const path = findPath(state.map, hero.pos, action.to, blocked, hero.speed);
      if (!path || path.length === 0) {
        return fail("That tile is not reachable this turn.");
      }

      hero.pos = { ...action.to };
      if (state.phase === "combat") hero.ap -= 1;
      revealAround(state.map, hero.pos, 6);
      events.push(`${hero.name} moves ${path.length} tile${path.length === 1 ? "" : "s"}.`);
      addLog(state, "system", events[0]);
      completeObjectives(state, "explore");
      break;
    }

    case "attack": {
      if (state.phase !== "combat") return fail("There is no active encounter.");
      if (!isHeroTurn(state)) return fail("Wait for your turn.");
      if (hero.ap <= 0) return fail("No action points left.");
      const target = state.monsters.find((m) => m.id === action.targetId && m.hp > 0);
      if (!target) return fail("That target is already down.");
      if (chebyshev(hero.pos, target.pos) > hero.range) return fail("Target is out of range.");
      if (!hasLineOfSight(state.map, hero.pos, target.pos)) return fail("Line of sight is blocked.");

      hero.ap -= 1;
      events.push(...resolveAttack(state, hero, target));
      break;
    }

    case "endTurn": {
      if (state.phase !== "combat") return fail("There is no active encounter.");
      if (!isHeroTurn(state)) return fail("Wait for your turn.");
      events.push(...advanceTurn(state));
      break;
    }

    case "interact": {
      if (state.phase === "combat") return fail("You cannot parley during combat.");
      const npc = state.npcs.find((n) => n.id === action.targetId) ?? state.npcs[0];
      if (!npc) return fail("There is no one here to talk to.");
      completeObjectives(state, "talk");
      events.push(`You speak with ${npc.name}.`);
      addLog(state, "dialogue", `${npc.name}: “You should not have come down here.”`);
      break;
    }

    case "rest": {
      if (state.phase === "combat") return fail("You cannot rest during combat.");
      const healed = Math.min(hero.maxHp - hero.hp, Math.ceil(hero.maxHp * 0.5));
      hero.hp += healed;
      hero.ap = hero.maxAp;
      events.push(`You take a short rest and recover ${healed} HP.`);
      addLog(state, "system", events[0]);
      break;
    }

    case "startCombat": {
      if (state.phase === "combat") return fail("An encounter is already active.");
      events.push(...startEncounter(state, action.templateId));
      break;
    }

    case "flee": {
      if (state.phase !== "combat") return fail("There is nothing to flee from.");
      state.monsters = [];
      state.encounter = null;
      state.order = [];
      state.turnIndex = 0;
      state.phase = "exploration";
      hero.ap = hero.maxAp;
      events.push("You break away and retreat to the entrance.");
      addLog(state, "system", events[0]);
      break;
    }

    default:
      return fail("Unknown action.");
  }

  state.rngCounter = Math.max(state.rngCounter, 0);
  state.updatedAt = Date.now();
  return { ok: true, state, events };
}

export function startEncounter(state: GameState, templateId?: string): string[] {
  const events: string[] = [];
  const hero = getHero(state);
  const theme =
    ROOM_THEMES.find((t) => t.name === state.location) ?? pick(state, ROOM_THEMES);
  const pool = templateId && BESTIARY[templateId] ? [templateId] : theme.monsterPool;
  const count = Math.min(1 + Math.floor(state.level / 2), 4, pool.length + 2);
  const spawns = [...state.map.monsterSpawns];
  const monsters: Combatant[] = [];

  for (let i = 0; i < count; i++) {
    const template = pool[i % pool.length];
    let pos = spawns.shift();
    if (!pos) {
      const blocked = new Set(
        [...state.party, ...monsters].filter((c) => c.hp > 0).map((c) => key(c.pos)),
      );
      const free: Vec | undefined = state.map.tiles
        .map((t, i) => ({ t, i }))
        .filter(({ t, i }) => {
          const p = { x: i % state.map.width, y: Math.floor(i / state.map.width) };
          return (t === "floor" || t === "door") && isFree(state.map, [...state.party, ...monsters], p) && !blocked.has(key(p)) && chebyshev(p, hero.pos) >= 3;
        })
        .map(({ i }) => ({ x: i % state.map.width, y: Math.floor(i / state.map.width) }))[0];
      pos = free;
    }
    if (!pos) break;
    monsters.push(makeMonster(template, state.level, pos, uid("mon")));
  }

  if (monsters.length === 0) {
    events.push("No enemies could be placed.");
    return events;
  }

  state.monsters = monsters;
  state.phase = "combat";
  state.encounter = {
    id: uid("enc"),
    name: `${theme.name} — Ambush`,
    status: "active",
    round: 1,
    rewardXp: 20 + state.level * 10,
    monsterIds: monsters.map((m) => m.id),
  };

  const combatants = [hero, ...monsters];
  for (const c of combatants) {
    c.initiative = d20(state) + Math.max(1, c.level);
    c.ap = c.maxAp;
  }
  const order = [...combatants].sort(
    (a, b) => b.initiative - a.initiative || (a.kind === "hero" ? -1 : 1),
  );
  state.order = order.map((c) => c.id);
  state.turnIndex = 0;

  events.push(
    `${monsters.length} enemies emerge from the dark: ${monsters.map((m) => m.name).join(", ")}.`,
  );
  addLog(state, "combat", events[0]);
  addLog(state, "combat", `Initiative: ${order.map((c) => `${c.name} ${c.initiative}`).join(" · ")}`);

  // If a monster won initiative, resolve its turn immediately.
  let guard = 0;
  while (state.phase === "combat" && !isHeroTurn(state) && guard++ < 12) {
    events.push(...advanceTurn(state));
  }
  if (isHeroTurn(state)) {
    events.push(`Your turn. ${hero.ap} action points.`);
  }
  return events;
}

function resolveAttack(state: GameState, attacker: Combatant, target: Combatant): string[] {
  const events: string[] = [];
  const roll = d20(state);
  const total = roll + attacker.attackBonus;
  const crit = roll === 20;
  const fumble = roll === 1;

  if (fumble) {
    events.push(`${attacker.name} rolls ${roll} — a critical miss!`);
    addLog(state, "combat", events[0]);
    return events;
  }

  if (!crit && total < target.ac) {
    events.push(`${attacker.name} rolls ${roll}+${attacker.attackBonus}=${total} vs AC ${target.ac} — miss.`);
    addLog(state, "combat", events[0]);
    return events;
  }

  const spec = crit ? { ...attacker.damage, count: attacker.damage.count * 2 } : attacker.damage;
  const dmg = rollDamage(state, spec);
  target.hp = Math.max(0, target.hp - dmg.total);
  events.push(
    `${attacker.name} ${crit ? "CRITS" : "hits"} ${target.name} for ${dmg.total} (${formatDamage(spec)}: ${dmg.rolls.join("+")}${dmg.bonus ? `+${dmg.bonus}` : ""}).`,
  );
  addLog(state, "combat", events[0]);

  if (target.hp <= 0) {
    events.push(`${target.name} falls.`);
    addLog(state, "combat", events[events.length - 1]);
    if (target.kind === "monster") {
      const xp = target.xpValue ?? 20;
      awardXp(state, xp);
      state.gold += randInt(state, 2, 8);
      events.push(`+${xp} XP.`);
    }
  }
  checkEncounterEnd(state);
  return events;
}

function checkEncounterEnd(state: GameState): void {
  if (state.phase !== "combat" || !state.encounter) return;
  const hero = getHero(state);
  if (hero.hp <= 0) {
    state.encounter.status = "lost";
    state.phase = "defeat";
    addLog(state, "combat", "The party falls. The dark closes in.");
    return;
  }
  if (state.monsters.every((m) => m.hp <= 0)) {
    state.encounter.status = "won";
    state.phase = "exploration";
    state.order = [];
    state.turnIndex = 0;
    const reward = state.encounter.rewardXp;
    awardXp(state, reward);
    state.gold += randInt(state, 10, 25);
    addLog(state, "combat", `Encounter won! +${reward} XP and a handful of gold.`);
    completeObjectives(state, "combatWon");
    hero.ap = hero.maxAp;
  }
}

function advanceTurn(state: GameState): string[] {
  const events: string[] = [];
  let guard = 0;
  while (state.phase === "combat" && guard++ < 30) {
    state.turnIndex += 1;
    if (state.turnIndex >= state.order.length) {
      state.turnIndex = 0;
      if (state.encounter) state.encounter.round += 1;
      addLog(state, "system", `— Round ${state.encounter?.round ?? 1} —`);
    }

    const active = activeCombatant(state);
    if (!active) {
      // Everyone on the order is dead; close the encounter out.
      checkEncounterEnd(state);
      break;
    }

    beginTurn(state, active);
    if (active.hp <= 0) continue;

    if (active.kind === "hero") {
      events.push(`${active.name}'s turn. ${active.ap} action points.`);
      break;
    }

    events.push(...monsterTurn(state, active));
    checkEncounterEnd(state);
    if (state.phase !== "combat") break;
  }
  return events;
}

function beginTurn(state: GameState, c: Combatant): void {
  c.ap = c.maxAp;
  const remaining = [];
  for (const cond of c.conditions) {
    if (cond.id === "poisoned") {
      c.hp = Math.max(0, c.hp - 2);
      addLog(state, "combat", `${c.name} takes 2 poison damage.`);
    }
    if (cond.id === "burning") {
      c.hp = Math.max(0, c.hp - 3);
      addLog(state, "combat", `${c.name} takes 3 fire damage.`);
    }
    cond.turns -= 1;
    if (cond.turns > 0) remaining.push(cond);
  }
  c.conditions = remaining;
  if (c.hp <= 0) {
    addLog(state, "combat", `${c.name} succumbs.`);
    if (c.kind === "monster") awardXp(state, c.xpValue ?? 20);
  }
}

function monsterTurn(state: GameState, monster: Combatant): string[] {
  const events: string[] = [];
  const heroes = state.party.filter((h) => h.hp > 0);
  if (heroes.length === 0) return events;
  const target = heroes.sort(
    (a, b) => chebyshev(monster.pos, a.pos) - chebyshev(monster.pos, b.pos),
  )[0];

  if (
    chebyshev(monster.pos, target.pos) <= monster.range &&
    hasLineOfSight(state.map, monster.pos, target.pos)
  ) {
    events.push(...resolveAttack(state, monster, target));
    return events;
  }

  const blocked = new Set(
    allCombatants(state)
      .filter((c) => c.hp > 0 && c.id !== monster.id)
      .map((c) => key(c.pos)),
  );
  const reachable = reachableTiles(state.map, monster.pos, monster.speed, blocked);
  let best: Vec | undefined;
  let bestDist = chebyshev(monster.pos, target.pos);
  for (const k of reachable.keys()) {
    const [x, y] = k.split(",").map(Number);
    const p = { x, y };
    const d = chebyshev(p, target.pos);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (best && !samePos(best, monster.pos)) {
    monster.pos = best;
    events.push(`${monster.name} advances.`);
  }

  if (
    chebyshev(monster.pos, target.pos) <= monster.range &&
    hasLineOfSight(state.map, monster.pos, target.pos)
  ) {
    events.push(...resolveAttack(state, monster, target));
  }
  return events;
}

export function awardXp(state: GameState, amount: number): void {
  state.xp += amount;
  while (state.xp >= state.xpNext) {
    state.xp -= state.xpNext;
    state.level += 1;
    state.xpNext = 100 + (state.level - 1) * 75;
    const hero = getHero(state);
    hero.level = state.level;
    hero.maxHp += 6;
    hero.hp = hero.maxHp;
    hero.attackBonus += 1;
    hero.damage = { ...hero.damage, bonus: hero.damage.bonus + 1 };
    addLog(
      state,
      "system",
      `Level up! ${hero.name} is now level ${state.level}. Max HP ${hero.maxHp}, attack +${hero.attackBonus}.`,
    );
  }
}

function completeObjectives(state: GameState, trigger: Quest["objectives"][number]["trigger"]): void {
  for (const quest of state.quests) {
    if (quest.status !== "active") continue;
    for (const obj of quest.objectives) {
      if (!obj.done && obj.trigger === trigger) {
        obj.done = true;
        addLog(state, "quest", `Objective complete: ${obj.text}`);
      }
    }
    if (quest.objectives.every((o) => o.done)) {
      quest.status = "complete";
      awardXp(state, quest.rewardXp);
      addLog(state, "quest", `Quest complete: ${quest.title}. +${quest.rewardXp} XP.`);
    }
  }
}

export function addQuest(
  state: GameState,
  quest: Omit<Quest, "id" | "status">,
): GameState {
  const next = clone(state);
  next.quests.push({ ...quest, id: uid("quest"), status: "active" });
  addLog(next, "quest", `New quest: ${quest.title} — ${quest.description}`);
  next.updatedAt = Date.now();
  return next;
}

export function addNpc(
  state: GameState,
  npc: { name: string; persona: string },
): GameState {
  const next = clone(state);
  next.npcs.push({ ...npc, id: uid("npc"), disposition: 0 });
  next.updatedAt = Date.now();
  return next;
}

/** Move the party into a freshly generated room. Geometry is engine-owned. */
export function enterNextRoom(
  state: GameState,
  name: string,
  description: string,
): GameState {
  const next = clone(state);
  const host = { seed: next.seed, rngCounter: next.rngCounter };
  const layout = generateRoom(host);
  next.rngCounter = host.rngCounter;
  next.map = layout.map;
  next.location = name.trim().slice(0, 80) || "Uncharted Hall";
  next.monsters = [];
  next.encounter = null;
  next.order = [];
  next.turnIndex = 0;
  next.phase = "exploration";
  const hero = getHero(next);
  hero.pos = layout.spawn;
  hero.ap = hero.maxAp;
  revealAround(next.map, hero.pos, 6);
  addLog(next, "narration", description.trim().slice(0, 700));
  addLog(next, "system", `You enter ${next.location}.`);
  next.updatedAt = Date.now();
  return next;
}

export function describeState(state: GameState): string {
  const hero = getHero(state);
  const active = activeCombatant(state);
  const monsters = state.monsters
    .filter((m) => m.hp > 0)
    .map((m) => `${m.name} (${m.hp}/${m.maxHp} HP) at ${m.pos.x},${m.pos.y}`)
    .join("; ");
  return [
    `Campaign: ${state.name}`,
    `Location: ${state.location}`,
    `Phase: ${state.phase}; Round: ${state.encounter?.round ?? 0}`,
    `Hero: ${hero.name} lvl ${state.level}, ${hero.hp}/${hero.maxHp} HP, AC ${hero.ac}, AP ${hero.ap}/${hero.maxAp}, at ${hero.pos.x},${hero.pos.y}`,
    `Active: ${active ? `${active.name} (${active.kind})` : "none"}`,
    `Monsters: ${monsters || "none"}`,
    `Quests: ${state.quests.map((q) => `${q.title} [${q.status}]`).join("; ")}`,
    `Map: ${state.map.width}x${state.map.height}`,
  ].join("\n");
}