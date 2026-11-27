# Dungeon Master RPG

A browser-based dark-fantasy RPG where an **AI Dungeon Master** generates rooms, quests, NPC
dialogue and combat narration on the fly — while a **deterministic TypeScript rules engine** owns
every roll, hit point, turn order and level-up. The model is a storyteller, never a referee.

**Live production:** https://dungeon-master-rpg.vercel.app

Built with **Next.js 16 · React 19 · Framer Motion · React Three Fiber · Canvas 2D · Vercel AI SDK 7 · Drizzle ORM · PostgreSQL**.

---

## Why this architecture

AI Dungeon-style games usually let the model mutate state. That is fun for a demo and unplayable in
production: the model forgets HP, invents damage, and breaks the math. This project splits authority:

```
┌─────────────┐   action (zod)   ┌──────────────────┐   resolved events   ┌─────────────┐
│  React/Canvas│ ───────────────▶ │ Deterministic    │ ──────────────────▶ │  AI Dungeon │
│  client      │ ◀─────────────── │ rules engine     │                     │  Master     │
└─────────────┘   state + log    │ (pure TypeScript)│ ◀────────────────── │ (stream)    │
                                 └──────────────────┘   narration only    └─────────────┘
                                          │
                                          ▼
                                   PostgreSQL (jsonb)
```

* **The engine is the only writer of mechanical state.** Actions are validated with zod, then
  resolved by pure functions using a seeded PRNG.
* **The AI receives state and resolved events, and returns prose or validated JSON.** Room geometry,
  spawn points, quest rewards and stat blocks are generated/validated by the engine.
* **Every random decision is reproducible** from `(seed, rngCounter)`. A save is auditable and can be
  replayed.
* **Postgres stores the full game state as JSONB**, keyed by campaign UUID and an httpOnly guest
  session cookie.

## Features

- **Exploration** — procedurally generated, connectivity-guaranteed rooms with fog of war.
- **Turn-based combat** — initiative, 2 AP, movement, line of sight, cover, critical hits/misses,
  conditions, monster AI, XP, gold and level-ups.
- **AI Dungeon Master** — streamed narration after actions, room dressing, quest generation and
  in-character NPC dialogue (OpenAI or OpenRouter).
- **Three classes** — Fighter, Rogue, Mage with distinct HP/AC/speed/range/damage.
- **Bestiary** — goblins, skeletons, cultists, slimes and ogres, scaled by level.
- **Quest journal** — engine-tracked objectives (`combatWon`, `explore`, `talk`) and XP rewards.
- **Canvas map** — HiDPI rendering, fog of war, reachable-tile and target highlighting, HP bars,
  active-turn glow.
- **Postgres saves** with guest sessions; in-memory fallback for zero-config local demos.
- **Responsive UI** — desktop three-column layout, mobile-friendly stacking.
- **Motion & 3D** — Framer Motion page/element transitions, a live WebGL d20 scene (React Three Fiber), custom 3D-styled SVG icon set, animated HP/XP bars, tab underlines and toasts.
- **Tested core** — 12 Vitest cases covering determinism, connectivity, movement, combat, XP and rooms.

## Quick start

```bash
npm install
cp .env.example .env          # add your free OpenRouter API key

# Start Postgres (or set DATABASE_URL to Neon/Supabase/Vercel Postgres)
docker run -d --name dungeon-pg \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=dungeon \
  -p 5432:5432 postgres:16

npm run db:push
npm run dev                   # http://localhost:3000
```

No `DATABASE_URL`? The app falls back to an in-memory store so you can still play locally
(state is lost on restart).

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | production | Postgres connection string |
| `OPENROUTER_API_KEY` | yes for AI | Free-tier OpenRouter key |
| `AI_MODEL` | no | Free model id ending in `:free`; defaults to `nvidia/nemotron-3-ultra-550b-a55b:free` |
| `APP_URL` | no | OpenRouter attribution header |

Without an AI key the app still runs: narration uses a deterministic fallback and room/quest
generation uses built-in templates. **Only free OpenRouter models are allowed** — a non-`:free`
`AI_MODEL` is ignored and replaced with the free default.

## Scripts

```bash
npm run dev        # Next dev server
npm run build      # production build
npm start          # serve production build
npm test           # Vitest rules-engine suite
npm run db:push    # apply Drizzle schema
```

> The build uses `next build --webpack`. Next 16's Turbopack currently panics while tracing the
> three.js module graph; webpack builds cleanly and is what Vercel runs via `vercel.json`.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/campaigns` | Create campaign `{name, heroClass, heroName?, seed?}` |
| `GET` | `/api/campaigns` | List campaigns for the guest session |
| `GET` | `/api/campaigns/:id` | Load full state |
| `DELETE` | `/api/campaigns/:id` | Delete campaign |
| `POST` | `/api/campaigns/:id/action` | Validate + resolve `{type: move\|attack\|endTurn\|interact\|rest\|startCombat\|flee}` |
| `POST` | `/api/campaigns/:id/ai` | `{kind: narrate\|room\|quest\|dialogue}` — streams text or returns validated JSON |

All campaign routes enforce ownership via the `dm_session` httpOnly cookie.

## Deploy to Vercel

1. Push this repo to GitHub/GitLab.
2. Create a Postgres database (Neon, Supabase, or Vercel Postgres) and copy the connection string.
3. Import the repo into Vercel.
4. Add environment variables: `DATABASE_URL`, `OPENROUTER_API_KEY` (free-tier),
   `AI_MODEL` (optional free model), `APP_URL` (optional).
5. Run `npm run db:push` against the production database (from your machine or CI).
6. Deploy. `vercel.json` pins the Next.js framework and `iad1` region.

The app is serverless-friendly: routes are `nodejs` runtime, `force-dynamic`, and the Postgres
client uses a small pooled connection (`max: 4`).

## Project layout

```
src/
  app/                 Next.js App Router (landing, play, API routes)
  components/
    home/              new-game + continue UI (motion + 3D hero scene)
    game/              GameClient, Canvas renderer, sidebar
    three/             WebGL d20 scene (React Three Fiber)
    ui/                icons, ambient background, motion primitives
  lib/
    rules/             pure deterministic engine (types, rng, dice, map, combat, content)
    ai/                provider, prompts, structured generation, streaming
    db/                Drizzle schema + Postgres/memory stores
    server/            guest session cookie
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full design,
[docs/ROADMAP.md](docs/ROADMAP.md) for what comes next, and
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the live preview and production deployment steps.

## License

Apache-2.0. See [LICENSE](LICENSE).