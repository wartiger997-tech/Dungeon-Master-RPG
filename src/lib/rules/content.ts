import type { Combatant, DamageSpec, HeroClassId, Vec } from "./types";

export interface HeroClassDef {
  id: HeroClassId;
  name: string;
  tagline: string;
  hp: number;
  ac: number;
  speed: number;
  attackBonus: number;
  damage: DamageSpec;
  range: number;
  sprite: string;
  color: string;
}

export const HERO_CLASSES: Record<HeroClassId, HeroClassDef> = {
  fighter: {
    id: "fighter",
    name: "Fighter",
    tagline: "Steel, discipline, and a very large sword.",
    hp: 14,
    ac: 17,
    speed: 5,
    attackBonus: 5,
    damage: { count: 1, sides: 8, bonus: 3 },
    range: 1,
    sprite: "🛡️",
    color: "#f59e0b",
  },
  rogue: {
    id: "rogue",
    name: "Rogue",
    tagline: "If you can see it, it is already too late.",
    hp: 10,
    ac: 15,
    speed: 6,
    attackBonus: 5,
    damage: { count: 1, sides: 6, bonus: 3 },
    range: 1,
    sprite: "🗡️",
    color: "#34d399",
  },
  mage: {
    id: "mage",
    name: "Mage",
    tagline: "The laws of physics are more of a suggestion.",
    hp: 8,
    ac: 13,
    speed: 5,
    attackBonus: 4,
    damage: { count: 1, sides: 10, bonus: 2 },
    range: 6,
    sprite: "🔮",
    color: "#a78bfa",
  },
};

export interface MonsterDef {
  id: string;
  name: string;
  hp: number;
  ac: number;
  speed: number;
  attackBonus: number;
  damage: DamageSpec;
  range: number;
  xp: number;
  sprite: string;
  archetype: "melee" | "ranged" | "brute";
  blurb: string;
}

export const BESTIARY: Record<string, MonsterDef> = {
  goblin: {
    id: "goblin",
    name: "Goblin Skirmisher",
    hp: 7,
    ac: 13,
    speed: 6,
    attackBonus: 4,
    damage: { count: 1, sides: 6, bonus: 2 },
    range: 1,
    xp: 25,
    sprite: "👺",
    archetype: "melee",
    blurb: "Small, loud, and armed with something pointy.",
  },
  skeleton: {
    id: "skeleton",
    name: "Skeleton Guard",
    hp: 9,
    ac: 14,
    speed: 5,
    attackBonus: 4,
    damage: { count: 1, sides: 6, bonus: 2 },
    range: 1,
    xp: 25,
    sprite: "💀",
    archetype: "melee",
    blurb: "Still following orders, centuries after the kingdom fell.",
  },
  cultist: {
    id: "cultist",
    name: "Ashen Cultist",
    hp: 8,
    ac: 12,
    speed: 5,
    attackBonus: 4,
    damage: { count: 1, sides: 8, bonus: 1 },
    range: 6,
    xp: 35,
    sprite: "🧙",
    archetype: "ranged",
    blurb: "Hurls embers and half-remembered prayers.",
  },
  slime: {
    id: "slime",
    name: "Cave Slime",
    hp: 12,
    ac: 10,
    speed: 3,
    attackBonus: 3,
    damage: { count: 1, sides: 6, bonus: 1 },
    range: 1,
    xp: 20,
    sprite: "🟢",
    archetype: "melee",
    blurb: "Digests first, asks questions never.",
  },
  ogre: {
    id: "ogre",
    name: "Ogre Brute",
    hp: 22,
    ac: 13,
    speed: 5,
    attackBonus: 5,
    damage: { count: 2, sides: 6, bonus: 2 },
    range: 1,
    xp: 60,
    sprite: "👹",
    archetype: "brute",
    blurb: "A wall of muscle with the tactical subtlety of a landslide.",
  },
};

export interface RoomTheme {
  id: string;
  name: string;
  description: string;
  monsterPool: string[];
  ambience: string;
}

export const ROOM_THEMES: RoomTheme[] = [
  {
    id: "crypt",
    name: "The Sunken Crypt",
    description:
      "Water beads on ancient stone. The air tastes of copper and old incense, and somewhere below, something is dragging chains.",
    monsterPool: ["skeleton", "cultist", "goblin"],
    ambience: "distant dripping",
  },
  {
    id: "tavern",
    name: "The Guttering Lantern",
    description:
      "A tavern that should have burned down a century ago. The fire is warm, the ale is suspicious, and the barkeep has too many teeth.",
    monsterPool: ["goblin", "cultist", "slime"],
    ambience: "out-of-tune lute",
  },
  {
    id: "forest",
    name: "The Whisperwood",
    description:
      "Trees lean inward as if sharing a secret. Every path looks the same, and the birds have stopped singing.",
    monsterPool: ["goblin", "slime", "ogre"],
    ambience: "wind through leaves",
  },
  {
    id: "ruins",
    name: "The Broken Observatory",
    description:
      "A shattered dome opens to a sky with too many stars. Brass instruments point at nothing in particular.",
    monsterPool: ["cultist", "skeleton", "ogre"],
    ambience: "humming brass",
  },
];

export const HERO_NAMES = [
  "Sable",
  "Corvin",
  "Mira",
  "Thorne",
  "Ash",
  "Wren",
  "Dorian",
  "Kestrel",
];

export const NPC_NAMES = [
  "Sister Mira",
  "Old Hobb",
  "The Archivist",
  "Captain Vey",
  "Nim",
  "Brother Aldric",
];

export const QUEST_TEMPLATES = [
  {
    title: "A Light in the Dark",
    description: "Something is moving beneath the crypt. Put it down before it reaches the village.",
    objectives: ["Clear the chamber", "Recover the sunstone"],
  },
  {
    title: "The Missing Cartographer",
    description: "A mapmaker vanished while charting these halls. Find what remains of the expedition.",
    objectives: ["Search the room", "Defeat the guardians"],
  },
  {
    title: "Ashes and Embers",
    description: "Cultists are feeding a fire that should not exist. Snuff it out.",
    objectives: ["Break the ritual", "Survive the ambush"],
  },
];

export function makeHero(
  classId: HeroClassId,
  name: string,
  pos: Vec,
  id = "hero",
): Combatant {
  const def = HERO_CLASSES[classId];
  return {
    id,
    name,
    kind: "hero",
    level: 1,
    hp: def.hp,
    maxHp: def.hp,
    ac: def.ac,
    speed: def.speed,
    ap: 2,
    maxAp: 2,
    pos,
    initiative: 0,
    attackBonus: def.attackBonus,
    damage: { ...def.damage },
    range: def.range,
    conditions: [],
    sprite: def.sprite,
  };
}

export function makeMonster(
  templateId: string,
  level: number,
  pos: Vec,
  id: string,
): Combatant {
  const def = BESTIARY[templateId] ?? BESTIARY.goblin;
  const scale = Math.max(0, level - 1);
  const hp = def.hp + scale * 3;
  return {
    id,
    name: def.name,
    kind: "monster",
    level,
    hp,
    maxHp: hp,
    ac: def.ac + Math.floor(scale / 2),
    speed: def.speed,
    ap: 2,
    maxAp: 2,
    pos,
    initiative: 0,
    attackBonus: def.attackBonus + Math.floor(scale / 2),
    damage: { ...def.damage },
    range: def.range,
    conditions: [],
    sprite: def.sprite,
    xpValue: def.xp + scale * 5,
    archetype: def.archetype,
  };
}