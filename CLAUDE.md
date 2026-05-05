# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## ⚠️ This codebase is deliberately broken

`flawed-pos` is a **live-demo / workshop** project. It ships with **four intentional defects** that are the whole point of the repo:

1. **BOLA / IDOR** — `app/orders/[userId]/page.tsx` reads `userId` from the URL and never checks ownership.
2. **SQL injection** — `app/api/orders/search/route.ts` concatenates user input into raw SQL and does not filter by `user_id`.
3. **No pagination** — same `app/orders/[userId]/page.tsx` does `SELECT *` without `LIMIT`.
4. **No tests** — `lib/totals.ts` (and everything else) has zero coverage.

**Do not "fix" these unprompted.** They are the protagonists of the demo, documented in `README.md`, and called out with `// FLAW #N` comments in the source. If asked to harden the app, confirm scope before touching them. Other bugs (typos, broken imports, dependency issues) are fair game.

## Commands

```bash
pnpm install
pnpm seed         # creates pos.db with 3 users + ~1500 orders; prints UUIDs
pnpm db:reset     # wipes and re-seeds (passes --reset to scripts/seed.ts)
pnpm dev          # Next dev server on :3000
pnpm build        # next build
pnpm start        # next start
pnpm lint         # eslint (flat config, eslint-config-next)
```

There is **no test runner configured** — that is FLAW #4. Don't pretend `pnpm test` exists.

Demo credentials live in the README; password for all seeded users is `demo1234`.

## Architecture notes worth knowing up front

- **Next.js 16 App Router + Turbopack, React 19, Tailwind v4, pnpm.** See AGENTS.md above — APIs differ from older Next.js; check `node_modules/next/dist/docs/` before writing route/middleware/config code.
- **`proxy.ts` at the repo root replaces `middleware.ts`.** This is a Next.js 16 rename. The exported function is `proxy`, the matcher only covers `/orders/:path*`, and it gates on *authentication only* — authorization is intentionally absent (FLAW #1).
- **API routes under `/app/api/**` are NOT covered by the proxy matcher.** They check sessions individually (or, in the case of search, don't check anything beyond the user being logged in).
- **Database is SQLite via `better-sqlite3`.** `lib/db.ts` exports a `getDb()` singleton; the schema is defined inline as `CREATE TABLE IF NOT EXISTS` and applied on first call. The DB file path is `pos.db` at the repo root (override with `DB_PATH`). WAL mode + `foreign_keys = ON` are enabled. Don't introduce a separate migrations system — schema lives in `db.ts`.
- **Sessions are `iron-session`** (`lib/session.ts`). `getSession()` wraps `cookies()` from `next/headers` (which is async in this Next.js version). `SESSION_SECRET` falls back to a hardcoded demo value — keep it that way unless explicitly asked.
- **Routing skeleton** (full layout in `README.md` — don't restate it):
  - `app/orders/[userId]/page.tsx` — owner-scoped order list (BOLA + no-pagination flaws live here)
  - `app/api/orders/search/route.ts` — search endpoint (SQLi flaw lives here)
  - `app/orders/page.tsx` redirects to `/orders/<session.user.id>`; that's why the URL exposes the UUID and makes the BOLA demo discoverable.
- **`@/*` path alias** maps to the repo root (`tsconfig.json`).
- **Money is stored in cents** as integers (`subtotal_cents`, `tax_cents`, `total_cents`, `unit_price_cents`). Never introduce floats. `lib/totals.ts` has the math; `formatMoney(cents)` is the display helper.

## Style for this repo

- Comments that label intentional flaws (`// FLAW #N: ...`) are part of the demo's pedagogy. Don't strip them.
- README.md is in Spanish and is user-facing for the workshop. If you edit it, keep the tone and language.
