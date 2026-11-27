# Architecture

## 1. Design goal

The product requirement is deceptively simple:

> An AI generates rooms, quests, dialogue and combat narration, but the game math must be
> deterministic and unbreakable.

That rules out the common "let the LLM call tools that mutate the world" design. Instead this
project uses **split authority**:

| Concern | Owner | Why |
| --- | --- | --- |
| Map geometry, connectivity, spawn safety | `rules/map.ts` | Guarantees playable rooms |
| Dice, hit/miss, damage, HP, death | `rules/dice.ts`, `rules/engine.ts` | Math cannot be hallucinated |
| Turn order, AP, range, line of sight | `rules/engine.ts` | Rules are testable and replayable |
| XP, gold, level-ups, quest completion | `rules/engine.ts` | Progression is auditable |
| Room fiction, quest text, NPC voice | `ai/generate.ts` | This is what models are good at |
| Persistence | `db/store.ts` + Postgres JSONB | Save states survive restarts |

## 2. Request flow

### Player action

```
Canvas click / button
   │  {type:"move", to:{x,y}} or {type:"attack", targetId}
   ▼
POST /api/campaigns/:id/action
   │  zod discriminated union
   ▼
load state (Postgres, ownership-checked)
   ▼
applyAction(state, action)          ← pure, structuredClone
   │  ├─ validate phase / turn / AP / range / LOS / occupancy
   │  ├─ seeded RNG (seed + rngCounter)
   │  ├─ resolve movement / attack / monster turns
   │  └─ award XP, complete objectives, append log
   ▼
save state
   ▼
{ state, events }
   ▼
client setState + optional POST /ai {kind:"narrate"} → streamed prose
```

### AI generation

```
POST /ai {kind:"room"|"quest"}
   ▼
generateObject(schema)  ──►  validate with zod + engine constraints
   │                         (theme exists, 2–4 objectives, length caps)
   ▼
engine.enterNextRoom() / engine.addQuest()   ← geometry & rewards engine-owned
   ▼
save + return state
```

If the model is unavailable, malformed, or returns impossible content, the route falls back to
built-in templates. The player never sees a broken room or an invalid quest.

## 3. Determinism

`rules/rng.ts` implements a counter-based PRNG:

```
value = mulberry32( FNV1a(`${seed}:${rngCounter}`) )()
```

* The seed is stored on the campaign.
* `rngCounter` is stored in the state and advanced on every random decision.
* The same seed + same action sequence ⇒ same map, same initiative, same damage.
* `structuredClone` gives each action a fresh draft; a rejected action does not advance the RNG.

This is what makes the AI safe: it can suggest fiction, but it cannot choose a damage number.

## 4. Combat model

* Grid: 22×14, 4-directional movement, Chebyshev range.
* Hero: 2 AP per turn. Move = 1 AP (up to speed), attack = 1 AP.
* Attack: d20 + attackBonus vs AC; natural 1 misses, natural 20 crits (double damage dice).
* Damage: `count d sides + bonus`, rolled by the engine.
* Line of sight: Bresenham; walls block, doors do not.
* Monsters: deterministic archetypes (`melee`, `ranged`, `brute`) that path toward the nearest hero
  using BFS reachable tiles, then attack if in range.
* Death: monster removed from play, XP awarded immediately; encounter completion grants a bonus.
* Level-up: +6 max HP, full heal, +1 attack, +1 damage bonus, rising XP threshold.

## 5. Data model

`campaigns` table:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | equals `state.id` |
| `owner_id` | text | guest session UUID |
| `name` | text | campaign name |
| `state` | jsonb | full `GameState` |
| `created_at` / `updated_at` | timestamptz | |

The whole state is stored as JSONB. This is a deliberate trade-off: the schema is versioned inside
`GameState.version`, and the state graph is small (one hero, ≤4 monsters, ≤160 log entries). It
keeps save/load atomic and avoids N+1 writes. A future multi-party version can normalize combatants
into their own table without changing the engine.

## 6. Session & ownership

`dm_session` is a random UUID in an httpOnly, SameSite=Lax cookie (Secure on Vercel). Every route
loads state with `ownerId` in the `WHERE` clause, so one guest cannot read or mutate another's save.
There are no passwords in the MVP; accounts are a roadmap item.

## 7. AI provider abstraction

`ai/provider.ts` builds one OpenAI-compatible client pointed at OpenRouter:

* `OPENROUTER_API_KEY` → `https://openrouter.ai/api/v1`.
* **Free tier only**: model ids must end in `:free` (or be `openrouter/free`). A non-free
  `AI_MODEL` is rejected and replaced with the free default.
* Structured generation tries a short list of free models before falling back to templates.

Structured output uses `generateObject` + zod. Streaming uses `streamText(...).toTextStreamResponse()`.
Both are wrapped in try/catch with deterministic fallbacks, so a provider outage degrades the
experience instead of breaking the game.

## 8. Reverse-engineering notes

No source repository or proprietary assets were provided, so this is a clean-room implementation of
the written specification rather than a byte-for-byte copy. The design borrows **patterns** that
production AI games and virtual tabletops converge on:

* **Authoritative server state** (Foundry VTT, Roll20) — clients send intents, never stats.
* **LLM as narrator, not engine** (AI Dungeon's "world info" + story cards) — the model gets a
  compact state block and resolved events.
* **Structured generation with validation** (Vercel AI SDK `generateObject`) — schemas are contracts.
* **Seeded procedural generation** (Dwarf Fortress, Noita) — reproducibility and testability.
* **Event-sourced combat log** — the log is the audit trail and the AI's short-term memory.
* **JSONB save states** — cheap, atomic, versionable.

What is intentionally *not* copied: proprietary art, text, names, and code. All content in this repo
is original or generic.

## 9. Scaling & production notes

* Routes are `nodejs`, `force-dynamic`; no edge-only APIs.
* Postgres pool is capped at 4 per instance; add PgBouncer/Neon pooling for high concurrency.
* AI calls are the latency bottleneck. Narration is optional (`DM on/off`) and can be cached per
  `(state.log hash)` in a future revision.
* Rate limiting and per-user AI budgets are not implemented in the MVP; add Upstash Redis or Vercel
  KV before public launch.
* Saves are single-writer. Multiplayer would require row-level locks or an event log.
* The in-memory store is for local/demo use only; Vercel serverless instances are ephemeral.

## 10. Test strategy

`src/lib/rules/engine.test.ts` covers:

1. PRNG stability.
2. Same seed → same world.
3. Room connectivity across 25 seeds.
4. Reachable movement + fog reveal.
5. Rejection of unreachable tiles.
6. Turn-order enforcement.
7. Encounter start, initiative and monster count.
8. Engine-resolved attack, AP spend, XP award.
9. Out-of-range rejection.
10. Level-up thresholds.
11. Flee.
12. Room transitions.

The AI layer is deliberately thin and fallback-guarded; the engine is where correctness lives.