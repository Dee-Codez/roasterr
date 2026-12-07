# RoastErr

**Roast my resume.** Upload a resume, get a score out of 100, a grade, and every lazy line quoted back to you.

**Live:** https://roasterr.debam.in

V1 of the viral loop: upload → roast → share card → friend checks their score.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: add GROQ_API_KEY
npm run dev
```

Open http://localhost:3000.

**It works without an API key.** The deterministic engine scores the resume, detects issues and writes burns from templates. Add `GROQ_API_KEY` and the prose is rewritten by Groq, with every quote verified against the source. Set `AI_PROVIDER=gemini` with a `GEMINI_API_KEY` to use Gemini instead.

## What is here

| Path | Purpose |
|---|---|
| `app/page.tsx` | Landing page: hero, dropzone, live burn ticker, sample roast |
| `app/r/[slug]/page.tsx` | Public roast report with OG metadata |
| `app/api/roast/route.ts` | Upload → parse → analyse → roast → store |
| `app/api/og/[slug]/route.tsx` | 1200×630 and 1080×1350 share cards |
| `app/api/roast/[slug]/route.ts` | Delete a roast and its stored report |
| `lib/analyze.ts` | Deterministic rubric: flags, sub-scores, burns, verdict |
| `lib/ai.ts` | Groq/Gemini pass, quote validation, graceful fallback |
| `lib/parse.ts` | PDF (`unpdf`), DOCX (`mammoth`), text |
| `lib/store.ts` | Supabase Postgres store, JSON file fallback in `.data/` |
| `lib/db.ts` | Postgres pool for the pooled Supabase connection |
| `lib/seo.ts` | Canonical origin + Open Graph / Twitter card metadata |
| `supabase/schema.sql` | Production table + RLS for P1 accounts |

## Social cards

`/` and `/privacy` share the static landing-page card at `public/og/landing-v1.jpg` (1200×630). Each roast report generates its own card at `/og/r/[slug]`. `lib/seo.ts` resolves the canonical origin from `NEXT_PUBLIC_SITE_URL`, then Vercel's production URL, then `https://roasterr.debam.in` — never localhost — so X/Twitter, Facebook, LinkedIn, WhatsApp, Slack and Discord always receive absolute image URLs.

The landing card's filename is versioned on purpose. X caches a card by its image URL for about a week and retired the Card Validator, so changing the artwork without changing the URL leaves a stale preview. Bump `landing-vN.jpg` whenever the image changes. Report cards carry a `v` cache-buster for the same reason.

## The roast engine

Three passes:

1. **Extract** — PDF/DOCX/text → clean text. Files are never stored.
2. **Analyse** — section parsing and regex heuristics produce flags (buzzwords, weak verbs, missing metrics, skill inflation, passive voice, clichés, missing dates, references line, emoji, all-caps, contact gaps) and the score. The score is deterministic and never delegated to a model.
3. **Write** — Groq (or Gemini) returns `verdict`, `headline`, `burns[]` and `fixes[]`. Every `burn.quote` is normalised and checked against the resume; unverified burns are dropped. Fewer than three survivors → the heuristic roasts are used.

Scoring: Impact 30 · Specificity 20 · Clarity 20 · ATS 20 · Credibility 10.

## Design

Editorial burn report: near-black site, warm paper document, ember accents. Instrument Serif (self-hosted in `assets/`, also used by the OG image), system sans for UI, mono for quotes and labels. No WebGL, mobile-first.

## Supabase

The `roasts` table, indexes, RLS policies and the `auth.users` foreign key are in `supabase/schema.sql`. Apply it once (already applied to project `zlqmdmjqjgngneexulct`).

Set `DATABASE_URL` to the **pooled** connection string from Supabase → Connect (the `aws-1-<region>.pooler.supabase.com:6543` host here; the direct `db.*` host is IPv6-only). The store uses Postgres automatically when `DATABASE_URL` is present, and falls back to `.data/reports` otherwise.

Public reads are limited to `is_public = true and deleted_at is null`; owners can read and delete their own rows. Server writes connect with the database role, so they are not blocked by RLS. Auth is built into Supabase and email/OTP is enabled by default; `roasts.user_id` is ready for the account UI.

## Deployment

- **GitHub:** https://github.com/Dee-Codez/roasterr (private)
- **Vercel:** https://roasterr.debam.in (custom domain on `debam.in`) · project alias `roasterr-ten.vercel.app`; linked to `main`, so pushes auto-deploy.
- **Vercel env:** `AI_PROVIDER`, `GROQ_API_KEY`, `GROQ_MODEL`, `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`.
- Functions run in `syd1`, next to the Supabase `ap-southeast-2` database. The OG route traces `assets/` so the share-card fonts deploy with the function.

## Production notes

- **Store:** Supabase Postgres when `DATABASE_URL` is set, JSON files in `.data/` otherwise. Apply `supabase/schema.sql` once; the `roasts` table, indexes and RLS policies are idempotent. The server connects with the database URL, so writes bypass RLS; public reads are limited to `is_public = true and deleted_at is null`.
- **Auth:** `roasts.user_id` references `auth.users`. Email/OTP auth is enabled by default in Supabase; add a `profiles` table when the account UI ships.
- **Rate limit:** in-memory, 6 roasts / 10 min / IP. Use Upstash Redis for multi-instance deployments.
- **Privacy:** the file and the full resume text are discarded; only the generated report (score, quoted lines, fixes) is kept; delete is one click. Redact emails/phones/links before sending text to the AI provider.
- **AI:** Groq is the default provider (`AI_PROVIDER=groq`, `GROQ_MODEL=openai/gpt-oss-120b`). Gemini stays available with `AI_PROVIDER=gemini`. No key → heuristics. The Groq model must support JSON mode.

## Roadmap

P1 accounts + saved roasts + score history + fix & re-roast → P1 LinkedIn/cover letter/GitHub README roasts → P2 leaderboard, Hall of Shame, Roast of the Day → P3 Resume Wrapped, Pro.

Full spec: `~/.opencode/plan/roasterr-build-spec.md`.
