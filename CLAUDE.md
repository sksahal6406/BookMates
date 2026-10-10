# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

ShelfShare — a peer-to-peer book borrowing platform (points-based deposits, no payments), currently in a pre-launch waitlist-validation phase ahead of the full MVP build. See `PRD.md` for product scope.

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

- `main` — the live, public production state.
- `product` — active MVP development. Kept in sync with `main` via fast-forward merges so shared infra (Prisma schema/migrations, auth lib, the pre-launch gate mechanism) doesn't diverge into conflicting histories. Rebase/fast-forward from `main` periodically rather than letting it drift.
- Vercel deploys `main` and `product` only (`vercel.json`'s `ignoreCommand` skips builds for every other branch/PR). `product` deployments need `WAITLIST_ONLY_MODE=false` set for that environment, or the pre-launch gate will redirect everything except `/` and `/api/*` back to `/`.
- Never commit without explicit user permission, and always confirm which branch a commit/push should target before doing it — don't assume the currently checked-out branch is correct.

## Pre-launch gate (`src/proxy.ts`)

The whole app currently sits behind a runtime toggle, not a branch difference: `WAITLIST_ONLY_MODE` (env var, defaults to gated unless explicitly `"false"`). When gated, only `/` and `/api/*` are reachable — every other route redirects to `/`. This lets `main` (production, gated) and `product`/previews (open) share identical code with no proxy.ts divergence to merge later. The previous JWT-based route-protection logic (guarding `/dashboard`, `/profile`, etc. behind login) is preserved in git history for when this gate is retired.

## Auth architecture

Self-managed — no Supabase, no third-party auth provider. All of it lives in `src/lib/auth/`:

- **Two login paths**, both issuing the same session: password (`bcryptjs` hash in `UserProfile.passwordHash`, nullable — OTP-only accounts have none) and email OTP (6-digit code, hashed, 10-min expiry, 5-attempt lockout, one active code per email+purpose in `EmailOtp`).
- **Sessions**: short-lived JWT access token (`jwt.ts`, signed via `jose` so it works in `proxy.ts`'s runtime) + long-lived opaque refresh token, stored hashed in `RefreshToken` and **rotated on every use** — reusing a revoked refresh token revokes the entire token family (theft detection).
- **Email verification / password reset** share one `VerificationToken` table keyed by a `type` enum, consumed once.
- `src/lib/auth/session.ts` (`getSessionUser()`) is the read path for "who is this request" in route handlers/server components — reads the access-token cookie, verifies it, returns `{ id, email }`.
- `toPublicUser()` in `serialize.ts` strips `passwordHash` before any `UserProfile` row leaves an API route — always route responses through it.
- Email sending (`mailer.ts`) is plain Nodemailer/SMTP, pointed at Mailpit locally (`docker-compose.yml`) or real SMTP (currently Gmail) via env vars — no vendor SDK lock-in.

## Data layer

Prisma is the only data access path — `src/lib/prisma/client.ts` builds the client via `@prisma/adapter-pg` over a `pg.Pool`, not Prisma's bundled engine. `src/lib/api/books.ts` is a **server-only** module (imports `getSessionUser()`, uses `fs` for local photo uploads to `public/uploads/`) — it must only be called from route handlers or server components, never from client components, since Prisma can't run in the browser. It's not yet wired into any UI (dead code kept ready for the product-branch build-out).

Schema naming: models are camelCase in Prisma, mapped to snake_case columns/tables via `@map`/`@@map` — there's no separate hand-written "database types" file; import types straight from `@prisma/client`.

## Design system (`src/app/globals.css`)

Documented in the CSS file itself — read the comment block at the top before styling anything. Summary: warm cream/ink palette (terracotta primary, forest secondary), Lora (serif) reserved for display headlines only, Albert Sans (sans) for all UI chrome — never swap that pairing. Generous rounded radii, large vertical section rhythm. This is the one design language for the whole product, not just the waitlist page.
