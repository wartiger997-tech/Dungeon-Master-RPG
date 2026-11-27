import { and, desc, eq } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { campaigns } from "./schema";
import type { GameState } from "@/lib/rules/types";

export interface CampaignSummary {
  id: string;
  name: string;
  location: string;
  level: number;
  phase: string;
  updatedAt: string;
}

export interface CampaignStore {
  list(ownerId: string): Promise<CampaignSummary[]>;
  get(id: string, ownerId: string): Promise<GameState | null>;
  create(ownerId: string, state: GameState): Promise<void>;
  save(id: string, ownerId: string, state: GameState): Promise<boolean>;
  remove(id: string, ownerId: string): Promise<boolean>;
}

function summarize(id: string, state: GameState): CampaignSummary {
  return {
    id,
    name: state.name,
    location: state.location,
    level: state.level,
    phase: state.phase,
    updatedAt: new Date(state.updatedAt).toISOString(),
  };
}

/** In-memory fallback so the app is runnable before Postgres is provisioned. */
class MemoryStore implements CampaignStore {
  private rows = new Map<string, { ownerId: string; state: GameState }>();

  async list(ownerId: string) {
    return [...this.rows.entries()]
      .filter(([, row]) => row.ownerId === ownerId)
      .map(([id, row]) => summarize(id, row.state))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async get(id: string, ownerId: string) {
    const row = this.rows.get(id);
    return row && row.ownerId === ownerId ? row.state : null;
  }

  async create(ownerId: string, state: GameState) {
    this.rows.set(state.id, { ownerId, state });
  }

  async save(id: string, ownerId: string, state: GameState) {
    const row = this.rows.get(id);
    if (!row || row.ownerId !== ownerId) return false;
    this.rows.set(id, { ownerId, state });
    return true;
  }

  async remove(id: string, ownerId: string) {
    const row = this.rows.get(id);
    if (!row || row.ownerId !== ownerId) return false;
    this.rows.delete(id);
    return true;
  }
}

class PostgresStore implements CampaignStore {
  private db;
  constructor(url: string) {
    const sql = postgres(url, { max: 4, prepare: false });
    this.db = drizzle(sql);
  }

  async list(ownerId: string) {
    const rows = await this.db
      .select()
      .from(campaigns)
      .where(eq(campaigns.ownerId, ownerId))
      .orderBy(desc(campaigns.updatedAt))
      .limit(50);
    return rows.map((r) => summarize(r.id, r.state));
  }

  async get(id: string, ownerId: string) {
    const rows = await this.db
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.id, id), eq(campaigns.ownerId, ownerId)))
      .limit(1);
    return rows[0]?.state ?? null;
  }

  async create(ownerId: string, state: GameState) {
    await this.db.insert(campaigns).values({
      id: state.id,
      ownerId,
      name: state.name,
      state,
    });
  }

  async save(id: string, ownerId: string, state: GameState) {
    const rows = await this.db
      .update(campaigns)
      .set({ name: state.name, state, updatedAt: new Date() })
      .where(and(eq(campaigns.id, id), eq(campaigns.ownerId, ownerId)))
      .returning({ id: campaigns.id });
    return rows.length > 0;
  }

  async remove(id: string, ownerId: string) {
    const rows = await this.db
      .delete(campaigns)
      .where(and(eq(campaigns.id, id), eq(campaigns.ownerId, ownerId)))
      .returning({ id: campaigns.id });
    return rows.length > 0;
  }
}

let cached: CampaignStore | undefined;

export function getStore(): CampaignStore {
  if (cached) return cached;
  const url = process.env.DATABASE_URL?.trim();
  cached = url ? new PostgresStore(url) : new MemoryStore();
  return cached;
}

export const isPostgres = () => Boolean(process.env.DATABASE_URL?.trim());