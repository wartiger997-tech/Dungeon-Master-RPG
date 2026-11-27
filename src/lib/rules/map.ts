import { randInt, type RngHost } from "./rng";
import type { Combatant, GameMap, TileKind, Vec } from "./types";

export const key = (p: Vec) => `${p.x},${p.y}`;
export const idx = (x: number, y: number, width: number) => y * width + x;
export const samePos = (a: Vec, b: Vec) => a.x === b.x && a.y === b.y;

export function inBounds(map: GameMap, p: Vec): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < map.width && p.y < map.height;
}

export function tileAt(map: GameMap, p: Vec): TileKind {
  if (!inBounds(map, p)) return "void";
  return map.tiles[idx(p.x, p.y, map.width)];
}

export function isWalkable(map: GameMap, p: Vec): boolean {
  const t = tileAt(map, p);
  return t === "floor" || t === "door";
}

export function chebyshev(a: Vec, b: Vec): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

export function occupiedBy(
  combatants: Combatant[],
  p: Vec,
  ignoreId?: string,
): Combatant | undefined {
  return combatants.find((c) => c.id !== ignoreId && c.hp > 0 && samePos(c.pos, p));
}

export function isFree(map: GameMap, combatants: Combatant[], p: Vec, ignoreId?: string): boolean {
  return isWalkable(map, p) && !occupiedBy(combatants, p, ignoreId);
}

/** Breadth-first path. Returns tiles after `start`, excluding `start`. */
export function findPath(
  map: GameMap,
  start: Vec,
  goal: Vec,
  blocked: Set<string>,
  maxCost = Infinity,
): Vec[] | null {
  if (samePos(start, goal)) return [];
  if (!isWalkable(map, goal) || blocked.has(key(goal))) return null;

  const width = map.width;
  const startIdx = idx(start.x, start.y, width);
  const goalIdx = idx(goal.x, goal.y, width);
  const prev = new Map<number, number>();
  const dist = new Map<number, number>([[startIdx, 0]]);
  const queue: number[] = [startIdx];
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head++];
    const cx = cur % width;
    const cy = Math.floor(cur / width);
    const d = dist.get(cur)!;
    if (cur === goalIdx) break;
    if (d >= maxCost) continue;

    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height) continue;
      const ni = idx(nx, ny, width);
      if (blocked.has(`${nx},${ny}`)) continue;
      if (!isWalkable(map, { x: nx, y: ny })) continue;
      if (dist.has(ni)) continue;
      dist.set(ni, d + 1);
      prev.set(ni, cur);
      queue.push(ni);
    }
  }

  if (!dist.has(goalIdx)) return null;
  const path: Vec[] = [];
  let cur = goalIdx;
  while (cur !== startIdx) {
    path.push({ x: cur % width, y: Math.floor(cur / width) });
    const p = prev.get(cur);
    if (p === undefined) return null;
    cur = p;
  }
  return path.reverse();
}

/** Tiles reachable within `budget` movement points (occupied tiles block). */
export function reachableTiles(
  map: GameMap,
  start: Vec,
  budget: number,
  blocked: Set<string>,
): Map<string, number> {
  const width = map.width;
  const startIdx = idx(start.x, start.y, width);
  const dist = new Map<number, number>([[startIdx, 0]]);
  const queue: number[] = [startIdx];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const cx = cur % width;
    const cy = Math.floor(cur / width);
    const d = dist.get(cur)!;
    if (d >= budget) continue;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height) continue;
      const k = `${nx},${ny}`;
      if (blocked.has(k)) continue;
      if (!isWalkable(map, { x: nx, y: ny })) continue;
      const ni = idx(nx, ny, width);
      if (dist.has(ni)) continue;
      dist.set(ni, d + 1);
      queue.push(ni);
    }
  }
  const out = new Map<string, number>();
  for (const [i, d] of dist) {
    if (d > 0) out.set(`${i % width},${Math.floor(i / width)}`, d);
  }
  return out;
}

/** Bresenham line of sight. Walls block; doors do not. */
export function hasLineOfSight(map: GameMap, a: Vec, b: Vec): boolean {
  let x0 = a.x;
  let y0 = a.y;
  const x1 = b.x;
  const y1 = b.y;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (!(x0 === x1 && y0 === y1)) {
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
    if (x0 === x1 && y0 === y1) break;
    if (tileAt(map, { x: x0, y: y0 }) === "wall") return false;
  }
  return true;
}

export function revealAround(map: GameMap, center: Vec, radius: number): void {
  const seen = new Set(map.explored);
  for (let y = center.y - radius; y <= center.y + radius; y++) {
    for (let x = center.x - radius; x <= center.x + radius; x++) {
      if (x < 0 || y < 0 || x >= map.width || y >= map.height) continue;
      if (Math.hypot(x - center.x, y - center.y) > radius + 0.35) continue;
      seen.add(idx(x, y, map.width));
    }
  }
  map.explored = [...seen];
}

export interface RoomLayout {
  map: GameMap;
  spawn: Vec;
  monsterSpawns: Vec[];
  doors: Vec[];
}

/**
 * Deterministic room generator. The AI chooses the *theme and dressing*;
 * geometry, connectivity and spawn safety always come from this function.
 */
export function generateRoom(host: RngHost, width = 22, height = 14): RoomLayout {
  const tiles: TileKind[] = new Array(width * height).fill("floor");
  const set = (x: number, y: number, t: TileKind) => {
    tiles[idx(x, y, width)] = t;
  };

  for (let x = 0; x < width; x++) {
    set(x, 0, "wall");
    set(x, height - 1, "wall");
  }
  for (let y = 0; y < height; y++) {
    set(0, y, "wall");
    set(width - 1, y, "wall");
  }

  // Pillars / rubble. Never adjacent to the border so connectivity holds.
  const clusters = randInt(host, 2, 5);
  for (let i = 0; i < clusters; i++) {
    const cx = randInt(host, 3, width - 4);
    const cy = randInt(host, 2, height - 3);
    const len = randInt(host, 1, 3);
    const horizontal = nextBool(host);
    for (let j = 0; j < len; j++) {
      const x = horizontal ? cx + j : cx;
      const y = horizontal ? cy : cy + j;
      if (x > 0 && y > 0 && x < width - 1 && y < height - 1) set(x, y, "wall");
    }
  }

  const doors: Vec[] = [];
  const doorSide = randInt(host, 0, 3);
  const doorPos = randInt(host, 3, (doorSide % 2 === 0 ? width : height) - 4);
  if (doorSide === 0) doors.push({ x: doorPos, y: 0 });
  if (doorSide === 1) doors.push({ x: width - 1, y: doorPos });
  if (doorSide === 2) doors.push({ x: doorPos, y: height - 1 });
  if (doorSide === 3) doors.push({ x: 0, y: doorPos });
  for (const d of doors) set(d.x, d.y, "door");

  const map: GameMap = { width, height, tiles, explored: [], monsterSpawns: [] };
  const spawn = { x: Math.floor(width / 2), y: Math.floor(height / 2) };
  // Guarantee the hero spawn is floor.
  set(spawn.x, spawn.y, "floor");

  const occupied = new Set<string>([key(spawn)]);
  const monsterSpawns: Vec[] = [];
  const candidates: Vec[] = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = { x, y };
      if (isWalkable(map, p) && !occupied.has(key(p)) && chebyshev(p, spawn) >= 5) {
        candidates.push(p);
      }
    }
  }
  // Deterministic shuffle then take spread-out spawns.
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor((i * 2654435761 + host.rngCounter) % (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  for (const p of candidates) {
    if (monsterSpawns.length >= 6) break;
    if (monsterSpawns.every((m) => chebyshev(m, p) >= 2)) {
      monsterSpawns.push(p);
      occupied.add(key(p));
    }
  }

  revealAround(map, spawn, 6);
  map.monsterSpawns = monsterSpawns;
  return { map, spawn, monsterSpawns, doors };
}

function nextBool(host: RngHost): boolean {
  return randInt(host, 0, 1) === 1;
}