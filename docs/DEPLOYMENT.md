# Deployment

## Live anonymous preview

A temporary Vercel deployment was created from this repo:

**https://speedy-sulfur-ofn9cp5.tmp.now**

Claim it (keeps it from expiring) at:

**https://vercel.com/claim-deployment?code=626b9ef0-9d17-4ecd-9e71-78044e0aec9e**

The anonymous deployment expires 60 minutes after creation. It runs with the **in-memory
fallback store** and **no AI key**, because no Vercel account, Postgres instance, or AI key was
available in the build environment. That means:

- Campaign creation, movement, combat and room/quest generation work.
- Saves are per-instance and may not be visible to the next serverless invocation.
- Narration uses the deterministic fallback text.

For the real production deployment, provision Postgres and AI keys as below.

## Production deployment (permanent)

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
6. **Deploy**. `vercel.json` selects the Next.js framework and `iad1` region.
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