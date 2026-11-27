/**
 * Deterministic RNG.
 *
 * Every random decision in the game is derived from (seed, rngCounter).
 * Replaying the same action sequence from the same seed always produces the
 * same result, which makes saves auditable and lets the AI never touch math.
 */

export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RngHost {
  seed: string;
  rngCounter: number;
}

/** Advance the deterministic stream and return a float in [0, 1). */
export function nextRandom(host: RngHost): number {
  host.rngCounter += 1;
  return mulberry32(hashString(`${host.seed}:${host.rngCounter}`))();
}

export function randInt(host: RngHost, min: number, max: number): number {
  return min + Math.floor(nextRandom(host) * (max - min + 1));
}

export function pick<T>(host: RngHost, items: readonly T[]): T {
  return items[Math.floor(nextRandom(host) * items.length)];
}

export function shuffle<T>(host: RngHost, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(host) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}