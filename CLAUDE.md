# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

BookMates — a peer-to-peer book borrowing platform (points-based deposits, no payments). Live in production at bookmates.in: `product`'s MVP build (discover, shelf, lending/borrowing, points, profile) has merged into `main` and is deployed. See `PRD.md` for product scope.

## Commands

```bash
npm run dev              # start dev server (Next.js + Turbopack)
npm run build             # production build
npm run lint              # eslint
npx tsc --noEmit           # typecheck (no dedicated script — run directly)

# Local infra (Postgres + Mailpit SMTP catcher)
docker compose up -d
docker compose down        # add -v to also wipe the DB volume

# Prisma
npx prisma migrate dev --name <name>   # create + apply a migration (local)
npx prisma migrate deploy               # apply pending migrations (CI/prod)
npx prisma studio                       # browse local DB
```

There is no test suite configured yet.

Prisma reads `DATABASE_URL`/`DIRECT_URL` from `.env` (not `.env.local` — that's a Next.js-only convention the Prisma CLI doesn't follow). The Next.js app itself reads `.env.local`. Both files need the same DB values kept in sync locally.

## Branch strategy

- `main` — the live, public production state. Now carries the full MVP (merged from `product` for launch), not just the waitlist landing page.
- `product` — the ongoing integration branch for new feature work, same role as before launch. Kept in sync with `main` via fast-forward merges so shared infra (Prisma schema/migrations, auth lib, the pre-launch gate mechanism) doesn't diverge into conflicting histories. Rebase/fast-forward from `main` periodically rather than letting it drift; merge back to `main` for releases.
- Feature branches (e.g. `fix/product-v1`, `feat/email-ui`) branch off and target `product`, not `main`, unless a change is a production hotfix.
- Vercel deploys `main` only (`vercel.json`'s `ignoreCommand` skips builds for every other branch/PR, including `product`).
- Never commit without explicit user permission, and always confirm which branch a commit/push should target before doing it — don't assume the currently checked-out branch is correct.

## Launch gate (`src/proxy.ts`)

The app has launched: `WAITLIST_ONLY_MODE` is set to `"false"` in production, so all routes are reachable. The gate mechanism itself is still in the code (env var, defaults to gated unless explicitly `"false"`) and intentionally kept — it's the fastest way to re-gate the whole app behind just `/` (everything else redirects home) if ever needed, e.g. an incident or a deliberate soft-relaunch, without a code change or redeploying different logic. `robots.ts`/`sitemap.ts` mirror this same env var, so they don't need manual updates if the gate is ever toggled back on. The previous JWT-based route-protection logic (guarding `/dashboard`, `/profile`, etc. behind login) is preserved in git history for when this gate mechanism is eventually retired for good.

## Auth architecture

Self-managed — no Supabase, no third-party auth provider. All of it lives in `src/lib/auth/`:

- **Two login paths**, both issuing the same session: password (`bcryptjs` hash in `UserProfile.passwordHash`, nullable — OTP-only accounts have none) and email OTP (6-digit code, hashed, 10-min expiry, 5-attempt lockout, one active code per email+purpose in `EmailOtp`).
- **Sessions**: short-lived JWT access token (`jwt.ts`, signed via `jose` so it works in `proxy.ts`'s runtime) + long-lived opaque refresh token, stored hashed in `RefreshToken` and **rotated on every use** — reusing a revoked refresh token revokes the entire token family (theft detection).
- **Email verification / password reset** share one `VerificationToken` table keyed by a `type` enum, consumed once.
- `src/lib/auth/session.ts` (`getSessionUser()`) is the read path for "who is this request" in route handlers/server components — reads the access-token cookie, verifies it, returns `{ id, email }`.
- `toPublicUser()` in `serialize.ts` strips `passwordHash` before any `UserProfile` row leaves an API route — always route responses through it.
- Email sending (`mailer.ts`) is plain Nodemailer/SMTP, pointed at Mailpit locally (`docker-compose.yml`) or real SMTP (currently Gmail) via env vars — no vendor SDK lock-in.

## Data layer

Prisma is the only data access path — `src/lib/prisma/client.ts` builds the client via `@prisma/adapter-pg` over a `pg.Pool`, not Prisma's bundled engine. `src/lib/api/books.ts` is a **server-only** module (imports `getSessionUser()`, uses `fs` for local photo uploads to `public/uploads/`) — it must only be called from route handlers or server components, never from client components, since Prisma can't run in the browser. It's live, backing the `/api/books*` and `/api/transactions*` route handlers.

Schema naming: models are camelCase in Prisma, mapped to snake_case columns/tables via `@map`/`@@map` — there's no separate hand-written "database types" file; import types straight from `@prisma/client`.

## Design system (`src/app/globals.css`)

Documented in the CSS file itself — read the comment block at the top before styling anything. Summary: warm cream/ink palette (terracotta primary, forest secondary), Lora (serif) reserved for display headlines only, Albert Sans (sans) for all UI chrome — never swap that pairing. Generous rounded radii, large vertical section rhythm. This is the one design language for the whole product, not just the marketing page.
