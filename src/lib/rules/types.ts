export interface Vec {
  x: number;
  y: number;
}

export type TileKind = "floor" | "wall" | "door" | "void";

export interface GameMap {
  width: number;
  height: number;
  tiles: TileKind[];
  /** Indices of tiles the party has seen. */
  explored: number[];
  /** Pre-validated monster spawn points for this room. */
  monsterSpawns: Vec[];
}

export type ConditionId = "poisoned" | "prone" | "blinded" | "burning";

export interface Condition {
  id: ConditionId;
  turns: number;
}

export interface DamageSpec {
  count: number;
  sides: number;
  bonus: number;
}

export type CombatantKind = "hero" | "monster";

export interface Combatant {
  id: string;
  name: string;
  kind: CombatantKind;
  level: number;
  hp: number;
  maxHp: number;
  ac: number;
  speed: number;
  ap: number;
  maxAp: number;
  pos: Vec;
  initiative: number;
  attackBonus: number;
  damage: DamageSpec;
  range: number;
  conditions: Condition[];
  sprite: string;
  /** Only for monsters: xp granted on death. */
  xpValue?: number;
  /** Only for monsters: deterministic behaviour profile. */
  archetype?: "melee" | "ranged" | "brute";
}

export interface QuestObjective {
  id: string;
  text: string;
  done: boolean;
  trigger: "combatWon" | "explore" | "talk" | "reach";
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  status: "active" | "complete" | "failed";
  objectives: QuestObjective[];
  rewardXp: number;
}

export interface Npc {
  id: string;
  name: string;
  persona: string;
  disposition: number;
}

export type LogKind =
  | "system"
  | "combat"
  | "narration"
  | "quest"
  | "dialogue"
  | "error";

export interface LogEntry {
  id: string;
  round: number;
  kind: LogKind;
  text: string;
  at: number;
}

export interface Encounter {
  id: string;
  name: string;
  status: "active" | "won" | "lost";
  round: number;
  rewardXp: number;
  monsterIds: string[];
}

export type Phase = "exploration" | "combat" | "defeat";

export interface GameState {
  version: 1;
  id: string;
  seed: string;
  rngCounter: number;
  name: string;
  heroClass: HeroClassId;
  level: number;
  xp: number;
  xpNext: number;
  gold: number;
  phase: Phase;
  location: string;
  map: GameMap;
  party: Combatant[];
  monsters: Combatant[];
  encounter: Encounter | null;
  quests: Quest[];
  npcs: Npc[];
  log: LogEntry[];
  /** Index into the initiative order for the current round. */
  turnIndex: number;
  order: string[];
  createdAt: number;
  updatedAt: number;
}

export type GameAction =
  | { type: "move"; to: Vec }
  | { type: "attack"; targetId: string }
  | { type: "endTurn" }
  | { type: "interact"; targetId?: string }
  | { type: "rest" }
  | { type: "startCombat"; templateId?: string }
  | { type: "flee" };

export type ActionResult =
  | { ok: true; state: GameState; events: string[] }
  | { ok: false; error: string };

export type HeroClassId = "fighter" | "rogue" | "mage";

export interface CreateGameInput {
  name: string;
  heroClass: HeroClassId;
  seed?: string;
  heroName?: string;
}