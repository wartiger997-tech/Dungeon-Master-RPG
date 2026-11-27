import { nextRandom, type RngHost } from "./rng";
import type { DamageSpec } from "./types";

export interface RollResult {
  total: number;
  rolls: number[];
  bonus: number;
}

export function rollDice(
  host: RngHost,
  count: number,
  sides: number,
  bonus = 0,
): RollResult {
  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(1 + Math.floor(nextRandom(host) * sides));
  }
  const subtotal = rolls.reduce((a, b) => a + b, 0);
  return { total: subtotal + bonus, rolls, bonus };
}

export function rollDamage(host: RngHost, spec: DamageSpec): RollResult {
  return rollDice(host, spec.count, spec.sides, spec.bonus);
}

export function d20(host: RngHost): number {
  return 1 + Math.floor(nextRandom(host) * 20);
}

export function formatDamage(spec: DamageSpec): string {
  return `${spec.count}d${spec.sides}${spec.bonus >= 0 ? "+" : ""}${spec.bonus}`;
}