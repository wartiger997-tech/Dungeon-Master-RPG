# Deployment

## Live production

**https://dungeon-master-rpg.vercel.app**

The GitHub repo is connected to Vercel and auto-deploys on push to `main`.
Production health check:

```json
{"ok":true,"postgres":true,"ai":false,"storage":"postgres"}
```

`postgres:true` means saves are persistent. `ai:false` means the free OpenRouter key is not yet set
in the Vercel project — add `OPENROUTER_API_KEY` and redeploy to enable AI (the app uses deterministic
fallbacks until then).

## Enable free-tier AI

1. Vercel → project → **Settings → Environment Variables**.
2. Add `OPENROUTER_API_KEY` = your free OpenRouter key.
3. Optional: `AI_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free` (this is the default).
4. Redeploy.

Only `:free` OpenRouter models are accepted; a paid model id is ignored and replaced with the free
default. Structured generation tries free fallbacks before using built-in templates.

## Production deployment (from scratch)

1. **Push** the repo to GitHub/GitLab.
2. **Create Postgres** — Neon, Supabase, or Vercel Postgres. Copy the pooled connection string.
3. **Import** the repo in Vercel.
4. **Add environment variables**:
   - `DATABASE_URL` — Postgres connection string
   - `OPENROUTER_API_KEY` — free-tier OpenRouter key
   - `AI_MODEL` — optional free model id ending in `:free` (default `nvidia/nemotron-3-ultra-550b-a55b:free`)
   - `APP_URL` — optional, used for OpenRouter attribution
5. **Apply the schema** from your machine/CI:
   ```bash
   DATABASE_URL="postgres://..." npm run db:push
   ```
6. **Deploy**. Pushing to `main` auto-deploys via the GitHub integration; `vercel.json` selects
   the Next.js framework and `iad1` region.
7. **Verify** `GET /api/health` returns `{"ok":true,"postgres":true,"ai":true}`.

## Local production check

```bash
npm run build
npm start
curl localhost:3000/api/health
```

## Notes

- Do not commit `.env`; `.gitignore` and `.vercelignore` exclude build output and dependencies.
- If you deploy with the Vercel CLI from a machine that has a local `.env`, move it aside first or
  set the variables in the Vercel dashboard. Vercel's anonymous CLI has been observed to upload
  `.env` when it is present, which can point the deployed app at `localhost`.
- The in-memory store is not suitable for production; always set `DATABASE_URL`.
- Add rate limiting / AI budgets before a public launch (see `docs/ROADMAP.md`).