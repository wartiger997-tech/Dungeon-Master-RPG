# Roadmap

## Shipped (v1.0)

- [x] Next.js 16 + React 19 + TypeScript strict mode
- [x] Framer Motion transitions, WebGL d20 scene, custom 3D-styled SVG assets
- [x] Canvas 2D renderer with HiDPI, fog of war, highlights, HP bars
- [x] Deterministic seeded RNG and pure rules engine
- [x] Grid movement, BFS pathfinding, line of sight, occupancy
- [x] Turn-based combat: initiative, 2 AP, crits, misses, monster AI
- [x] Three hero classes and five monster archetypes
- [x] XP, gold, level-ups, quest objectives
- [x] AI streaming narration (Vercel AI SDK)
- [x] Structured AI room + quest generation with zod validation and fallbacks
- [x] NPC dialogue streaming with disposition
- [x] PostgreSQL JSONB saves via Drizzle + guest sessions
- [x] In-memory fallback for zero-config local play
- [x] 12 Vitest tests for the engine
- [x] Production build + Vercel config

## Next (v1.1 — hardening)

- [ ] Rate limiting + per-session AI budgets (Upstash Redis / Vercel KV)
- [ ] Signed session cookies with `SESSION_SECRET` and account upgrade path
- [ ] Zod schema versioning + migration for older `GameState` saves
- [ ] AI response caching keyed by state hash
- [ ] Structured logs + Sentry + Vercel Analytics
- [ ] Playwright E2E: create → move → combat → win → reload persistence
- [ ] Accessibility pass: keyboard grid navigation, ARIA labels, focus rings
- [ ] Mobile control pad (D-pad + attack/end-turn) instead of tap-to-move only

## v1.2 — deeper game systems

- [ ] Party of up to 4 heroes with individual turns
- [ ] Inventory, equipment, loot tables with engine-validated affixes
- [ ] Spell system with slots/cooldowns and LOS
- [ ] Conditions: prone, blinded, burning, poisoned (hooks already exist)
- [ ] Environmental hazards, doors, chests, traps
- [ ] Quest objective triggers beyond combat/explore/talk
- [ ] NPC relationship memory and quest-giver state
- [ ] Multiple rooms per floor with a world map

## v1.3 — social & platform

- [ ] Accounts (NextAuth/Auth.js) + cross-device saves
- [ ] Shareable campaign links / spectate mode
- [ ] Multiplayer co-op with authoritative turn locks
- [ ] AI "director" that paces encounters to party strength
- [ ] Text-to-speech narration and ambient audio
- [ ] Export/import save JSON
- [ ] Localization (i18n) and content packs

## v2 — platform

- [ ] Campaign marketplace / community content
- [ ] Visual encounter editor
- [ ] Replay viewer with deterministic seed + action log
- [ ] Self-hostable Docker image
- [ ] Plugin API for custom rules modules

## Known limitations in v1.0

- Single hero; `party` is an array but the UI/engine assume one active hero.
- Monsters act automatically; there is no per-monster stat block editing.
- No accounts; saves are tied to a browser cookie.
- The AI can generate a new room during combat via the API (UI restricts it to exploration).
- Narration is generated after the action, not token-by-token during rules resolution.
- In-memory fallback is not shared across serverless instances.
- No rate limiting; deploy behind a provider budget or add Redis before public launch.