# ShelfShare

**Share stories, not shelves.**

A peer-to-peer book borrowing platform for Ahmedabad. Readers list books they own; neighbours borrow them. No money changes hands — borrowing is secured by a **refundable points deposit**, and the points economy rewards people who lend and return on time.

Product scope lives in [`PRD.md`](PRD.md). Architecture notes and conventions for AI coding agents live in [`CLAUDE.md`](CLAUDE.md).

> **Heads up on the PRD:** it was written before the build and still describes Supabase, Flutter and phone-OTP auth. The actual implementation is Next.js web + self-managed email auth + Prisma. Treat the PRD as the *product* source of truth (flows, points rules, success metrics) and this README + the code as the *technical* source of truth.

---

## Table of contents

- [Tech stack](#tech-stack)
- [Feature status](#feature-status)
- [Project setup](#project-setup)
- [Everyday commands](#everyday-commands)
- [Branching and how we work](#branching-and-how-we-work)
- [Deployments](#deployments)
- [Codebase map](#codebase-map)
- [Key concepts to understand before you write code](#key-concepts-to-understand-before-you-write-code)
- [Picking up a feature](#picking-up-a-feature)

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, React 19, TypeScript) |
| Styling | Tailwind CSS v4 + a custom design system in `src/app/globals.css` |
| Database | PostgreSQL + Prisma 5 (via `@prisma/adapter-pg` over a `pg.Pool`) |
| Auth | Self-managed — no Supabase, no third-party provider. `jose` JWTs + `bcryptjs` |
| Email | Nodemailer over plain SMTP (Mailpit locally, Gmail in prod) |
| Maps | Mapbox GL JS |
| Server state | TanStack Query |
| Client state | Zustand |
| Validation | Zod (shared between client forms and API routes) |
| Hosting | Vercel |

---

## Feature status

### Done and wired into the UI

| Area | What works |
|---|---|
| **Waitlist** | Public landing page, email capture, confirmation + thank-you emails |
| **Auth — password** | Sign up, sign in, sign out, forgot/reset password |
| **Auth — email OTP** | 6-digit code, hashed at rest, 10-min expiry, 5-attempt lockout, one active code per email+purpose |
| **Sessions** | Short-lived JWT access token + long-lived opaque refresh token, rotated on every use. Reusing a revoked token revokes the whole token family (theft detection) |
| **Email verification** | Verify-on-signup, resend, and a dashboard banner nagging unverified users. Verification is enforced before borrowing/lending actions |
| **Profile** | Name, bio, avatar, area label, stats (lent / borrowed / rating) |
| **Location** | Browser geolocation with a manual map-picker fallback, reverse-geocoded to a human area label |
| **Book listings** | Full CRUD — title, author, genre, language, condition, description, photos, deposit points, max borrow days, availability |
| **Discover** | Map + list view, radius chips, filters (genre, language, condition, deposit range), free-text search across title/author |
| **Borrow request** | Request → owner approves or declines, with emails to both sides |
| **Meetup negotiation** | Either side proposes a place/time; the other accepts or counters. A counter overwrites the card and flips whose turn it is to respond |
| **Handoff** | Owner mints a one-shot 8-char code; borrower enters it. A `pickup` code starts the loan, a `return` code closes it |
| **Settlement** | Deposit refund, completion bonus, lending bonus, late penalty — all written to an idempotent points ledger |
| **Cancellation** | Borrower and owner cancellation paths with the correct fees/penalties and emails |
| **Points** | Balance, full ledger history with human-readable reasons, borrow gate on low balance |
| **Book reviews** | One review per completed loan, star rating + comment, one owner reply, report-to-hide |
| **Transactional email** | 8 lifecycle emails (requested, approved, declined, pickup, return, meetup proposed/responded, cancelled) |

### Not built yet — up for grabs

| Feature | State today | Notes |
|---|---|---|
| **Return reminders** | Nothing | PRD §5.6 wants a reminder 1 day before due date. `CRON_SECRET` is already provisioned in env but there is **no cron route and no scheduled job**. Probably the easiest high-value pickup |
| **Referrals** | Enum + label only | `PointsReason.referral` exists and the ledger renders it, but nothing ever writes it. Needs referral codes, attribution, and the +200/+200 payout |
| **Dispute flow** | Badge only | `TransactionStatus.disputed` renders in `TransactionCard`, but no route can move a loan into it. Needs a raise-dispute action, evidence capture, and a resolution path |
| **Damage penalty** | Enum only | `PointsReason.damage_penalty` is unused. Depends on the dispute flow |
| **Verified badge** | Read, never written | `isVerified` is displayed in 3 places but nothing sets it. PRD §5.5 says: 3 successful transactions + verification |
| **In-app notifications** | Nothing | Email only today. PRD §5.6 wants an in-app activity feed |
| **Admin panel** | Nothing | PRD open question #5 — deferred |
| **Photo upload limit** | Unenforced | PRD §5.2 says max 5 photos per book; neither the form nor the API caps the count, and uploads go to the local `public/uploads/` directory rather than object storage — that needs solving before we scale |
| **Tests** | Nothing | No test runner configured at all. If you want to add one, raise it first so we pick one stack |

---

## Project setup

### Prerequisites

- **Node 20+** (CI runs Node 20)
- **Docker Desktop** — for local Postgres and the Mailpit email catcher
- A **Mapbox access token** — free tier is fine, get one at [account.mapbox.com](https://account.mapbox.com)

### 1. Clone and install

```bash
git clone https://github.com/sankett13/BookShare.git
cd BookShare
npm install
```

`npm install` runs `prisma generate` automatically via the `postinstall` hook.

### 2. Start local infrastructure

```bash
docker compose up -d
```

This gives you:

- **Postgres 16** on `localhost:5432` (user/password/db all `shelfshare`)
- **Mailpit** — an SMTP catcher on port `1025`, with a web inbox at **http://localhost:8025**. Every email the app sends locally lands there instead of a real address.

### 3. Configure environment

You need **two files with the same database values**, because Next.js and the Prisma CLI read different files:

- `.env.local` — read by the Next.js app
- `.env` — read by the Prisma CLI (it does *not* understand `.env.local`)

Copy the template and fill it in:

```bash
cp .env.example .env.local
cp .env.example .env     # keep DATABASE_URL / DIRECT_URL identical in both
```

Then set these values:

| Variable | Local value |
|---|---|
| `DATABASE_URL` / `DIRECT_URL` | `postgresql://shelfshare:shelfshare@localhost:5432/shelfshare?schema=public` |
| `AUTH_JWT_SECRET` | Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | `localhost` / `1025` / `false` — leave `SMTP_USER` and `SMTP_PASS` blank for Mailpit |
| `SMTP_FROM` | `ShelfShare <no-reply@shelfshare.local>` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` |
| `WAITLIST_ONLY_MODE` | **`false`** — see below, this one matters |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Your Mapbox token |

> **⚠️ Set `WAITLIST_ONLY_MODE=false` locally.** The whole app sits behind a pre-launch gate (`src/proxy.ts`). When it is on, *every route except `/` and `/api/*` redirects to the landing page* — so `/discover`, `/auth/login` and the rest will silently bounce you home and it will look like the app is broken. It defaults to **on** unless the value is the literal string `"false"`.

### 4. Set up the database

```bash
npx prisma migrate dev
```

This applies all migrations to your local Postgres and regenerates the client.

### 5. Run it

```bash
npm run dev
```

Open http://localhost:3000. Sign up with any email — the verification mail appears in the Mailpit inbox at http://localhost:8025.

---

## Everyday commands

```bash
npm run dev              # dev server
npm run build            # production build
npm run lint             # eslint
npx tsc --noEmit         # typecheck — no npm script for this, run it directly

docker compose up -d     # start Postgres + Mailpit
docker compose down      # stop them (add -v to also wipe the DB volume)

npx prisma migrate dev --name <name>   # create + apply a migration locally
npx prisma migrate deploy              # apply pending migrations (CI/prod)
npx prisma studio                      # browse the local DB in a GUI
npx prisma generate                    # regenerate the client after a schema edit
```

**Before you open a PR**, run `npm run lint` and `npx tsc --noEmit`. There is no test suite to run yet.

---

## Branching and how we work

We run **two parallel lines** off one repo: a *live waitlist* line and a *product* line. Know which one you're on.

```
  feat/your-feature ──┐
                      ▼
        product  ◄──────── the full MVP. All feature work happens here.
            ▲
            │ merge periodically (keeps shared infra in sync)
            │
        staging  ◄──────── pre-production for the live waitlist
            │
            ▼ PR
          main   ◄──────── LIVE PRODUCTION. Waitlist only, publicly visible.
```

### The branches

| Branch | What's on it | Who touches it |
|---|---|---|
| **`main`** | **Live production.** Currently the waitlist landing page only, with the pre-launch gate ON. This is what the public sees | Nobody pushes directly. Merged from `staging` via PR |
| **`staging`** | Pre-production for the waitlist line. Also waitlist-only code today | Waitlist/landing fixes go here first, then PR to `main` |
| **`product`** | **Active MVP development.** Everything in the "Done" table above lives here and nowhere else. Currently ~7 commits ahead of `staging` | Your integration branch. Feature PRs merge in here |
| **`feat/*`** | Your working branch | You |

### Your workflow

```bash
# 1. Always branch off product, never off main or staging
git checkout product
git pull origin product
git checkout -b feat/return-reminders

# 2. Build the thing, commit as you go

# 3. Push and open a PR into product (not main!)
git push -u origin feat/return-reminders
```

**Rules:**

1. **Branch off `product`.** `main` and `staging` do not have the app on them — branching off either means you start without Discover, auth pages, transactions, any of it.
2. **PR into `product`.** Never open a PR straight to `main`. `main` is live.
3. **Keep `product` in sync with `staging`.** When waitlist/landing fixes land on `staging`, merge `staging` into `product` so shared code (Prisma schema and migrations, the auth lib, the pre-launch gate in `src/proxy.ts`) doesn't drift into a conflicting history. Do this regularly — don't let it pile up:
   ```bash
   git checkout product
   git merge origin/staging
   ```
4. **Rebase your feature branch on `product`** before asking for review, so the PR is a clean diff.
5. **Confirm the target branch before every push.** Don't assume the branch you're checked out on is the right one.
6. **Never commit secrets.** `.env` and `.env.local` are gitignored — keep it that way.

### When the MVP launches

`product` eventually merges into `main` and the gate flips. Until then, treat `main` as frozen waitlist code.

---

## Deployments

| Branch | Deploys? | `WAITLIST_ONLY_MODE` |
|---|---|---|
| `main` | ✅ Production | `true` — public sees the waitlist only |
| `product` | ✅ Preview | **must be `false`** in Vercel env for that environment, or the preview redirects everything to `/` |
| everything else | ❌ Skipped | — |

Builds are filtered by the `ignoreCommand` in [`vercel.json`](vercel.json), which exits non-zero (= build) only for `main` and `product`. **Note:** `staging` is *not* in that list right now, so staging pushes do not get a Vercel build. Flag it if you need one.

**Database migrations** deploy via GitHub Actions ([`.github/workflows/prisma-migrate.yml`](.github/workflows/prisma-migrate.yml)) — it runs `prisma migrate deploy` on pushes to `main` that touch `prisma/`. Since `main` is waitlist-only, the product branch's migrations will all land at launch-merge time. If you add a migration, it is applied locally by you and in prod by that workflow — never by hand.

---

## Codebase map

```
src/
├── app/
│   ├── (marketing)/          # public landing, contact — the waitlist surface
│   ├── (app)/                # signed-in app: shelf, discover, my-books,
│   │                         #   borrowing, lending, points, profile
│   ├── auth/                 # login, signup, forgot/reset password
│   └── api/                  # route handlers (auth, books, transactions,
│                             #   points, reviews, profile, waitlist, contact)
├── components/
│   ├── auth/ dashboard/ discover/ map/ marketing/
│   ├── my-books/ reviews/ transactions/ ui/ waitlist/
├── lib/
│   ├── auth/                 # the whole auth system (see CLAUDE.md)
│   ├── api/                  # SERVER-ONLY data access — see warning below
│   ├── prisma/client.ts      # the only DB entry point
│   ├── transactions/         # loan state machine, handoff, tuning constants
│   ├── points/               # points rules + ledger labels
│   ├── discover/ geo/        # search params, distance, location fuzzing
│   └── notifications/        # transactional email senders
├── hooks/
└── proxy.ts                  # the pre-launch gate
prisma/
├── schema.prisma             # heavily commented — read it, it explains the domain
└── migrations/
```

---

## Key concepts to understand before you write code

**Read [`prisma/schema.prisma`](prisma/schema.prisma) first.** It is extensively commented and is the clearest explanation of the domain — especially the `PointsReason`, `MeetupStatus` and `HandoffKind` enums and the `HandoffCode` and `PointsLedger` models.

Then know these five things:

1. **`src/lib/api/*` is server-only.** It imports `getSessionUser()` and touches `fs` for photo uploads. Call it from route handlers and server components only — importing it into a client component will break the build, because Prisma cannot run in the browser.

2. **Always serialize users through `toPublicUser()`** (`src/lib/auth/serialize.ts`). It strips `passwordHash`. No `UserProfile` row leaves an API route without going through it.

3. **Exact coordinates never leave the server.** `Book.latitude/longitude` are the real location. Discover returns a *snapped* pin plus a human `areaLabel` instead — see [`src/lib/geo/fuzz.ts`](src/lib/geo/fuzz.ts). Don't add an endpoint that leaks the true point.

4. **The points ledger is idempotent by constraint.** `PointsLedger` has `@@unique([transactionId, userId, reason])`, so a retried settlement can never pay a bonus or refund twice. If you add a new payout, give it its own `PointsReason` rather than reusing one — otherwise the constraint will silently swallow your write.

5. **Follow the design system.** It is documented in a comment block at the top of [`src/app/globals.css`](src/app/globals.css) — read it before styling anything. Warm cream/ink palette, terracotta primary, forest secondary. **Lora (serif) is for display headlines only; Albert Sans (sans) for all UI chrome.** Never swap that pairing. Generous rounded radii, large vertical rhythm. This is the one design language for the whole product, not just the landing page.

Also note: **this is Next.js 16**, which has breaking changes from older versions you may know. [`AGENTS.md`](AGENTS.md) points at the bundled docs in `node_modules/next/dist/docs/` — check them before reaching for a pattern from an older Next.

---

## Picking up a feature

1. Pick something from the **"Not built yet"** table, or ask in the team channel.
2. Branch off `product` (see above).
3. Read the schema + the relevant `src/lib/` module before writing anything — most of the hard domain decisions are already made and commented.
4. If your change needs a schema change, create a migration with `npx prisma migrate dev --name <descriptive_name>` and commit it.
5. Run `npm run lint` and `npx tsc --noEmit`.
6. PR into `product`, describe what you changed and how to test it manually (no test suite yet, so reviewers need repro steps).

**Good first pickups:** return reminders (self-contained, env already provisioned), the verified badge (small, clear rule), in-app notification feed (visible impact).
