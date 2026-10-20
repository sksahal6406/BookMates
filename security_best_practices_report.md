# BookShare (ShelfShare) — Security Audit Report

**Date:** 2026-10-15 · **Scope:** entire repo at `C:\Work\BookShare` (Next.js 16.3.6 App Router, Prisma 5.22 + Postgres, self-managed JWT auth, nodemailer, Mapbox) · **Method:** static review, guided by the repo's `security-best-practices` Next.js spec, plus `npm audit` and git-history checks. A **dynamic test pass** against the local dev server then confirmed most findings; its results are in "Dynamic test results". One finding (F-3a, double refund) did not reproduce and is downgraded.

**Coverage.** I read every `src/app/api/**/route.ts`, all of `src/lib/**` (auth, data layer, handoff, points, reviews, geo, notifications), `prisma/schema.prisma`, the proxy, configs, CI workflow, docker-compose and `.env` handling. I did not read every UI component line by line. I grepped the whole `src` tree for XSS and redirect sinks and read the ones that turned up.

## Executive summary

The basics are solid:
- bcrypt at cost 12.
- Opaque tokens stored hashed.
- Refresh-token rotation with reuse detection.
- `HttpOnly` + `SameSite=Lax` cookies.
- zod validation on inputs.
- Ownership checks on every mutating route I read.
- No raw SQL.
- `.env` was never committed.

The serious problems are in the **business logic and privacy layer**, not the plumbing:

1. **The location-privacy design is defeated** by transaction responses that include the counterparty's email and exact profile coordinates (F-1).
2. **The points economy can be minted or stolen** through races (double refund, balance overdraft) and through deleting a book mid-loan (F-3, F-4).
3. **There is no rate limiting anywhere.** Combined with a non-atomic attempt counter on 6-digit OTP codes, that makes email-OTP account takeover and handoff-code guessing feasible (F-5).
4. **Account pre-hijacking** is possible because password sign-up never proves email ownership and OTP login doesn't revoke it (F-6).
5. **Unauthenticated endpoints send emails with attacker-controlled HTML** to arbitrary addresses (F-7).
6. **The installed `next` and `nodemailer` have published high-severity advisories** (F-9).

| Severity | Count | IDs |
|---|---|---|
| High | 5 | F-1 … F-5 |
| Medium | 7 | F-6 … F-12 |
| Low / Info | 10 | F-13 … F-22 |

---

## High

### F-1 · Counterparty email and exact home coordinates leak in every transaction response
- **Location:** [src/lib/auth/serialize.ts:3-7](src/lib/auth/serialize.ts#L3-L7), [:23-36](src/lib/auth/serialize.ts#L23-L36); consumed by [src/app/api/transactions/route.ts:28-31](src/app/api/transactions/route.ts#L28-L31) and every `/api/transactions/**` route.
- **Evidence:** `toPublicUser` removes only `passwordHash`. `UserProfile` also carries `email`, `latitude`, `longitude`, `areaLabel`, `locationUpdatedAt` and `emailVerified` ([schema.prisma:92-116](prisma/schema.prisma#L92-L116)). `toPublicTransaction` returns that for both `owner` and `borrower`.
- **Impact:** Any user with a verified email and ≥100 points (everyone starts with 500) can `POST /api/transactions {bookId}` on any available book. The response contains the **owner's email and the exact coordinates they saved via `/api/profile/location`**. That is typically their home. It makes the 400 m grid fuzzing in `geo/fuzz.ts` pointless, and the code comment on `profile/location/route.ts:8-12` promises the opposite ("only ever returned to them"). Owners get the same data about borrowers, and the requester doesn't need approval.
- **Fix:** Replace `toPublicUser` for counterparties with an allowlist DTO (`id`, `name`, `avatarUrl`, ratings, `isVerified`). Keep the full profile only for `/api/auth/me` and `/api/profile`. Don't send the counterparty's email at all, since notifications go out server-side. Reveal the exact meetup point only through `Transaction.meetup*`, as the schema intends.
- **Mitigation:** Add a test that asserts no `latitude`, `longitude` or `email` key appears in any `/api/transactions*` response for the other party.

### F-2 · Unvalidated file uploads written under `public/` (stored XSS or content hosting)
- **Location:** [src/lib/api/books.ts:503-518](src/lib/api/books.ts#L503-L518), [src/lib/api/profile.ts:23-34](src/lib/api/profile.ts#L23-L34).
- **Evidence:** The filename is `userId-timestamp-<original name, chars sanitised>`, so the attacker-chosen extension is kept (`.html`, `.svg`). There is no MIME or magic-byte check, no size limit, no file-count limit, and the files go into `public/uploads/...`.
- **Impact:** An attacker uploads `x.html` or `x.svg` containing script. If it is served, it runs on the app's origin with the victim's session when they open the link. `HttpOnly` stops cookie theft, but the script can call every API as the victim, including `/api/auth/me` (PII) and borrow, cancel and handoff actions. Unlimited size also allows disk exhaustion.
- **Caveat:** Next.js serves only files present in `public/` at build time. On Vercel the filesystem is read-only. So in production this code probably fails (500) rather than serving files. That is a functional bug, and the moment you "fix" it by pointing at object storage or a writable static dir, this becomes exploitable. Fix it before that happens.
- **Fix:**
  - Allowlist `image/jpeg|png|webp`, verify magic bytes, cap size (e.g. 5 MB) and count, and generate a random filename with a server-chosen extension.
  - Store in object storage (S3, R2 or Vercel Blob) on a separate origin.
  - Serve with `X-Content-Type-Options: nosniff`.
  - Re-encode the images (sharp) to strip payloads.

### F-3 · Race conditions let points be duplicated or overdrawn
- **Location:** [src/lib/api/books.ts:259-283](src/lib/api/books.ts#L259-L283) (`cancelWithRefund`), [:208-257](src/lib/api/books.ts#L208-L257) (`requestBorrow`), [:284-304](src/lib/api/books.ts#L284-L304) (`approveBorrow`).
- **Evidence:**
  - `cancelWithRefund` does an unconditional `tx.transaction.update({ where: { id } })`. The "is it still `requested`?" check happens earlier, outside the transaction ([:309](src/lib/api/books.ts#L309), [:340](src/lib/api/books.ts#L340)). Two concurrent decline or cancel calls both pass the check and **both refund**. Compare `cancelBorrowRequest`'s approved path, which correctly uses `updateMany({where:{status:"approved"}})`.
  - `requestBorrow` reads the balance at [:217-226](src/lib/api/books.ts#L217-L226) but decrements later inside the transaction with no guard, so N parallel requests on N books can take the balance below zero (free deposits).
  - `approveBorrow` is a read-then-write. Two competing requests for one book can both be approved.
- **Dynamic result (see "Dynamic test results"):** the overdraft (3b) and the double approval (3c) were **reproduced**. The double refund (3a) was **not**: 12 concurrent decline and cancel calls produced one refund and several 500s. The `@@unique([transactionId,userId,reason])` ledger constraint rolls the second refund back, so 3a is only a robustness bug (500 errors), not a points exploit.
- **Impact:** Negative balances (free deposits beyond the balance) and two borrowers approved for one book, which corrupt the ledger.
- **Fix:** Use conditional writes (`updateMany where status:"requested"`, check `count`), and for balances `updateMany where pointsBalance >= deposit` or `SELECT … FOR UPDATE` / Serializable isolation. Add a `CHECK (points_balance >= 0)` constraint.

### F-4 · Owner can delete a book mid-loan and destroy the borrower's held deposit
- **Location:** [src/app/api/books/[bookId]/route.ts:109-130](src/app/api/books/[bookId]/route.ts#L109-L130), [src/lib/api/books.ts:200-202](src/lib/api/books.ts#L200-L202), schema `Transaction.book … onDelete: Cascade` ([schema.prisma:254](prisma/schema.prisma#L254)).
- **Evidence:** DELETE checks only `ownerId`. There is no check for active transactions. Deleting the book cascades to its transactions. The deposit was already decremented from the borrower at request time, and nothing refunds it. The ledger rows survive with `transactionId = NULL`, but the balance is not restored.
- **Impact:** A malicious or sloppy owner wipes out borrowers' deposits (100-200 points each). Combined with F-3's economy, it is also a griefing tool. `PATCH` has the same gap: an owner can change `depositPoints`, location and the like while a loan is in flight.
- **Fix:** Refuse delete and edit of key fields while any transaction is in `requested|approved|borrowed` (or refund and cancel them inside a transaction first). Change the relation to `onDelete: Restrict`, or soft-delete books.

### F-5 · No rate limiting; OTP and handoff-code attempt limits are bypassable
- **Location:** all `/api/auth/*`, [src/lib/auth/otp.ts:27-48](src/lib/auth/otp.ts#L27-L48), [src/app/api/auth/otp/request/route.ts](src/app/api/auth/otp/request/route.ts), [src/lib/api/handoff.ts:245-264](src/lib/api/handoff.ts#L245-L264), `/api/contact`, `/api/waitlist`.
- **Evidence:**
  - No throttling exists on signin, signup, reset, OTP request or verify, contact or waitlist.
  - The OTP is 6 digits ([otp.ts:7-9](src/lib/auth/otp.ts#L7-L9)) with a 5-attempt cap, but the cap is enforced by a read-then-increment (`attempts >= MAX` is read at :37, and the increment happens at :42). Parallel guesses all read `attempts < 5` before any increment lands.
  - `createEmailOtp` deletes the old code and issues a fresh one with a reset counter on every request ([otp.ts:11-25](src/lib/auth/otp.ts#L11-L25)), and the request endpoint is unthrottled. So an attacker can loop request → 5 guesses → repeat.
  - The handoff code has the same shape: the lock is checked at [handoff.ts:252](src/lib/api/handoff.ts#L252) and incremented at :260. It is 8 chars / ~40 bits, so the race is less practical there, but a borrower who guesses the **return** code gets their deposit and a bonus without returning the book.
- **Impact:**
  - Takeover of any account via `purpose:"login"` OTP is feasible with enough requests. It is noisy (the victim gets floods of codes) but nothing stops it.
  - Password brute force on `/signin` is unthrottled, and the bcrypt cost makes `/signin` and `/signup` a cheap CPU DoS.
  - Email-bombing arbitrary addresses through reset, OTP, waitlist and contact.
- **Fix:**
  - Add per-IP and per-email rate limits (Upstash Ratelimit, Vercel WAF or Edge Config).
  - Make the attempt counter atomic: `updateMany({where:{id, attempts:{lt:MAX}}, data:{attempts:{increment:1}}})` and act on `count`.
  - Cap OTP requests per email (e.g. 3 per 15 min) and don't reset the lockout on re-issue.
  - Consider 8-digit OTPs and a CAPTCHA on public forms.

---

## Medium

### F-6 · Account pre-hijacking via unverified password sign-up
- **Location:** [src/app/api/auth/signup/route.ts:27-56](src/app/api/auth/signup/route.ts#L27-L56), [src/app/api/auth/otp/verify/route.ts:52-66](src/app/api/auth/otp/verify/route.ts#L52-L66), [src/app/api/auth/signin/route.ts:21-36](src/app/api/auth/signin/route.ts#L21-L36).
- **Evidence:** Sign-up creates the account and logs the user in immediately, with `emailVerified=false`. A later "login" OTP by the real owner succeeds against that same row, but does not mark the email verified, reset `passwordHash`, or revoke existing refresh tokens.
- **Impact:** An attacker pre-registers `victim@x.com` with their own password. The victim later tries to sign up, sees "already exists", and uses the OTP login. The attacker still holds the password and a 30-day refresh token for the victim's account.
- **Fix:** Treat unverified accounts as claimable. On a successful OTP login, set `emailVerified=true`, null `passwordHash` (or require a reset) and call `revokeAllRefreshTokensForUser`. Or require verification before issuing a session.

### F-7 · HTML injection in outbound email, and unauthenticated email relay
- **Location:** [src/lib/auth/mailer.ts:91](src/lib/auth/mailer.ts#L91) (waitlist `name`), [:158-161](src/lib/auth/mailer.ts#L158-L161) (contact `name`, `email`, `message`, `phone`), [:180](src/lib/auth/mailer.ts#L180) (confirmation `name`), [src/lib/notifications/transactions.ts:13, 61, 91, 109, 126, 147-148](src/lib/notifications/transactions.ts#L13) (user names, book titles, meetup place, cancel reason).
- **Evidence:** User-controlled strings are interpolated into HTML with no escaping. `/api/waitlist` and `/api/contact` are unauthenticated and email the **submitter-supplied address** with a body that includes the submitter-supplied name.
- **Impact:** Anyone can make your sender address deliver phishing or spam content (e.g. a `name` that is an `<a href=evil>` link) to any inbox, at volume (F-5). Authenticated users can do the same to a counterparty through names, titles or notes. `message.replace(/\n/g,"<br/>")` also passes raw HTML to the maintainers' inbox.
- **Fix:** HTML-escape every interpolated value (one `escapeHtml` helper in `mailer.ts`). Don't send confirmation emails to unverified addresses with user-chosen free text. Rate-limit and CAPTCHA the public forms.

### F-8 · Account and email enumeration
- **Location:** [signup/route.ts:27-30](src/app/api/auth/signup/route.ts#L27-L30) (409), [otp/request/route.ts:19-24](src/app/api/auth/otp/request/route.ts#L19-L24) (409/404), [signin/route.ts:22-27](src/app/api/auth/signin/route.ts#L22-L27) (a distinct message for OTP-only accounts, and no bcrypt on the missing-user path, so it is also a timing signal), [waitlist/route.ts:21](src/app/api/waitlist/route.ts#L21) (`alreadyJoined`).
- **Impact:** Anyone can test whether an email is registered. `reset-password` already does this correctly.
- **Fix:** Return generic responses. Run a dummy bcrypt compare when the user is absent. Handle "already exists" through the email channel.

### F-9 · Vulnerable dependencies (`npm audit --omit=dev`: 5 vulns, 2 critical, 3 high)
- **`next@16.3.6`** is in the affected range (16.0.0 – 16.3.7) for:
  - cache poisoning of SSG/ISR pages (GHSA-mcj8-r9mp-w47p, GHSA-4jqv-mc3x-m676);
  - SSRF in image optimisation (GHSA-cjq9-62q9-8jv4);
  - `use cache` Draft Mode leak (GHSA-3w37-wq28-93x7);
  - metadata image routes info disclosure (GHSA-f87g-xv8r-7p7x).

  The landing page uses ISR/`revalidatePath` ([waitlist/route.ts:30](src/app/api/waitlist/route.ts#L30)). Upgrade to `16.4.1`+.
- **`nodemailer@6.10.1`** has about 13 advisories. Several matter here because recipients are user-supplied: recipient-domain validation bypass / delivery to an attacker-controlled domain (GHSA-cc9r-2j5m-2m83, GHSA-wmmp-3585-3rmp, GHSA-mm7p-fcc7-pg87) and header and SMTP CRLF injection. Upgrade to the current major.
- `seroval`/`solid-js` (via `@tanstack/react-query-devtools`) are critical on paper but dev-only. `ReactQueryDevtools` is only active in development builds ([provider.tsx:25](src/lib/query/provider.tsx#L25)). `source-map-js` is build-time. Run `npm audit fix` for these.
- **Fix:** Upgrade `next` and `nodemailer`, then enable Dependabot or `npm audit` in CI.

### F-10 · No security headers or CSP
- **Location:** [next.config.ts](next.config.ts) is empty; [src/proxy.ts](src/proxy.ts) sets no headers; [vercel.json](vercel.json) has none.
- **Impact:** No `frame-ancestors` / `X-Frame-Options` (clickjacking on approve, cancel and handoff actions), no `nosniff` (matters for F-2), no CSP (so any XSS is unconstrained), no `Referrer-Policy`. Verification and reset tokens travel in URLs, so Referrer-Policy matters.
- **Fix:** Add `headers()` in `next.config.ts` (CSP with nonce via the proxy, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` that limits geolocation to self). The Mapbox domains will need allowlisting in CSP. I'm deliberately not recommending HSTS here.

### F-11 · Points-farming via Sybil accounts
- **Location:** [src/lib/transactions/constants.ts:27-34](src/lib/transactions/constants.ts#L27-L34), [handoff.ts:315-333](src/lib/api/handoff.ts#L315-L333), sign-up `WELCOME_POINTS = 500`.
- **Evidence:** The collusion brake is per owner-borrower **pair** only. Accounts are free (500 welcome points each, no rate limit, OTP sign-up marks email verified instantly), and one person controls both sides of the handoff code.
- **Impact:** Unlimited minting of lending and completion bonuses through throwaway accounts. This only matters if points ever gain value (rewards, perks, leaderboards).
- **Fix:** Rate-limit sign-ups, require a stronger identity signal before bonuses (phone, or a "first N successful loans" gate), and cap total bonus minting per user per window.

### F-12 · The pre-launch "waitlist gate" is not a security boundary
- **Location:** [src/proxy.ts:14-28](src/proxy.ts#L14-L28).
- **Evidence:** With `WAITLIST_ONLY_MODE` on, only page routes are redirected. **All `/api/*` stays open**, including sign-up, books and transactions.
- **Impact:** A "waitlist-only" production deployment still exposes the full API to anyone who finds it. Everything in this report applies there.
- **Fix:** If the product shouldn't be live, return 404/403 for non-waitlist API routes in the same gate.

---

## Low / Informational

| ID | Finding | Location |
|---|---|---|
| F-13 | **Email not normalised.** `A@x.com` and `a@x.com` are different users (Postgres `UNIQUE` is case-sensitive) and OTP/lookup are case-sensitive. Lowercase and trim in zod (`.toLowerCase()`). | all auth schemas, [schema.prisma:94](prisma/schema.prisma#L94) |
| F-14 | **`existingPhotos` is trusted.** Arbitrary strings from the client are stored as book photo URLs (external tracking pixels, `javascript:` strings if ever used in an `href`). Validate they are your own `/uploads/books/<own userId>-*` paths and belong to this book. | [books/[bookId]/route.ts:88-94](src/app/api/books/[bookId]/route.ts#L88-L94) |
| F-15 | **Non-atomic token consumption and refresh rotation.** `consumeVerificationToken` checks `usedAt` then updates, so two parallel uses can both succeed. `rotateRefreshToken` is read-then-write, so concurrent refreshes (two tabs) fork the family or trip reuse-detection logout. Use `updateMany where usedAt:null` / `revokedAt:null` and check `count`. Also invalidate other outstanding reset tokens when one is used or issued. | [tokens.ts:34-67, 101-123](src/lib/auth/tokens.ts#L34-L67) |
| F-16 | **Access JWT is not revocable.** After sign-out or a password reset it stays valid for up to 15 min. There is no `iss`/`aud`, and no check that the user still exists in `getSessionUser`. Acceptable at 15 min; add `iss`/`aud` and pin `algorithms:["HS256"]` in `jwtVerify`. | [jwt.ts:17-34](src/lib/auth/jwt.ts#L17-L34) |
| F-17 | **No CSRF/Origin check on cookie-authenticated POST/PATCH/DELETE.** Currently mitigated by `SameSite=Lax` plus JSON bodies, and several routes read `formData`. Add an `Origin`/`Sec-Fetch-Site` check in the proxy as defense in depth. | all `/api/**` |
| F-18 | **Open redirect after login.** `router.push(redirectTo)` takes the raw query value, so `?redirectTo=https://evil.example` navigates off-site after a successful login. Accept only values starting with a single `/` (not `//`). I haven't run this against Next's router, so treat the exact behaviour as unverified. | [login/page.tsx:13, 47, 98](src/app/auth/login/page.tsx#L13) |
| F-19 | **PII in logs and source.** The mailer logs recipient addresses and SMTP responses on every send ([mailer.ts:15-18](src/lib/auth/mailer.ts#L15-L18)); two personal Gmail addresses are hard-coded ([mailer.ts:111, 138](src/lib/auth/mailer.ts#L111)). Move recipients to env vars and log only message IDs. | `mailer.ts` |
| F-20 | **Unbounded request bodies.** `request.json()`/`formData()` have no size cap in app code (Vercel's platform limit is the only guard). | all routes |
| F-21 | **Dev infra defaults.** `docker-compose.yml` publishes Postgres (`shelfshare/shelfshare`) and Mailpit on all interfaces; bind to `127.0.0.1`. `.github/workflows/prisma-migrate.yml` uses unpinned `actions/*@v4` tags (pin to SHAs) and runs migrations with prod DB secrets on every push to `main` touching `prisma/**`, so protect the branch and use a GitHub Environment with required reviewers. | [docker-compose.yml:8-9](docker-compose.yml#L8-L9), [prisma-migrate.yml](.github/workflows/prisma-migrate.yml) |
| F-22 | **Secrets hygiene (good news, plus two notes).** `.env` is gitignored and absent from the git history (verified). The `AUTH_JWT_SECRET` is 64 chars, fine. `NEXT_PUBLIC_MAPBOX_TOKEN` is public by design, so restrict it by URL in the Mapbox dashboard. `NEXT_PUBLIC_APP_URL` is used to build the reset and verify links; make sure it is set in production, because a wrong value breaks those links. | `.env*` |

## What is done well (keep it)
- Passwords: bcrypt cost 12 ([password.ts:3](src/lib/auth/password.ts#L3)); `passwordHash` stripped from every response.
- Refresh and verification tokens, OTPs and handoff codes are stored **hashed**; the refresh token is rotated and the whole family is revoked on reuse.
- Cookies: `HttpOnly`, `SameSite=Lax`, `Secure` in production, and the refresh cookie is path-scoped to `/api/auth`.
- Every mutating route authenticates and checks ownership or party membership (no IDOR found in the routes I read). `points` and `handoff` GET are scoped to the caller.
- The handoff redeem/settlement and `cancelBorrowRequest` use conditional writes plus a unique ledger constraint, which is the pattern F-3 should copy.
- Prisma is used everywhere (no raw SQL), zod validates inputs, the Mapbox popup uses `textContent` ([DiscoverMap.tsx:38](src/components/discover/DiscoverMap.tsx#L38)), and the only `dangerouslySetInnerHTML` is static JSON-LD built from constants ([marketing page.tsx:274](src/app/(marketing)/page.tsx#L274)).
- Book coordinates are stripped in `toPublicBook` and snapped on Discover.

## Dynamic test results (2026-10-15)

Run against the local dev server (`localhost:3000`, `next dev`) with the local Docker Postgres and Mailpit. The script created throwaway `@sectest.local` users and removed them afterwards (0 left). Your one pre-existing local user was not touched. Nothing was sent to any external host. The script is at `scratchpad/dyn.mjs` in the session scratchpad directory, outside the repo.

| Test | Result | Evidence |
|---|---|---|
| F-1 PII leak | **Confirmed** | Borrower's `POST /api/transactions` response contained `owner.email` and `owner.latitude/longitude` (23.0301, 72.5602). Book coordinates were correctly stripped. |
| F-3b parallel overdraft | **Confirmed** | 5 parallel borrow requests of 200 points each from a 500 balance all returned 201; balance went to **-500**. |
| F-3c double approval | **Confirmed** | Two borrowers' requests for the same book were both approved (2 `approved` rows). |
| F-3a concurrent double refund | **Not reproduced** | 12 concurrent decline and cancel calls: exactly one refund, balance correct, but many 500s. The ledger unique constraint held. |
| F-4 delete mid-loan | **Confirmed** | Borrower balance 500 → 350 (held) → **350 after the owner deleted the book**; the transaction row was gone, so the 150 points were never refunded. |
| F-2 HTML upload | **Confirmed in dev** | `x.html` with a script payload accepted (201) and served at `/uploads/books/...` as `text/html`. Not yet checked on a production build. |
| F-5a login throttling | **Confirmed** | 40 wrong passwords in 9.5 s: all 401, no 429. |
| F-5b OTP attempt cap | **Confirmed** | 60 parallel wrong guesses against one code were all evaluated; the stored attempt counter reached **60** against a cap of 5. 10 further code requests all returned 200. |
| F-6 pre-hijack | **Confirmed** | After the victim logged in by OTP, the attacker's password sign-in and old refresh token both still returned 200, and `email_verified` stayed false. |
| F-7 email HTML injection | **Confirmed** | A contact submission with an `<a href="https://evil.example">` name was delivered to an arbitrary address with the anchor unescaped. |
| F-8, F-13 | **Confirmed** | Sign-up for an existing email returns 409, and `ALICE@…` created a second account. |
| F-14 | **Confirmed** | `existingPhotos` stored `https://evil.example/track.png` and `javascript:alert(1)`. |
| F-10 headers | **Confirmed in dev** | No CSP, X-Frame-Options, nosniff or Referrer-Policy. |
| F-17 | **Confirmed** | A request with `Origin: https://evil.example` and `Sec-Fetch-Site: cross-site` plus the session cookie was accepted (200). |
| F-20 | **Confirmed** | A 20 MB JSON body was parsed and returned 500, not 413. |
| IDOR / auth | **Pass** | Foreign transaction GET, handoff generation and book PATCH all returned 403; unauthenticated calls to `/me`, `/books/mine`, `/points` and `/transactions` returned 401. |
| Mass assignment on `/api/profile` | **Pass** | Extra `pointsBalance` / `isVerified` fields were ignored. |
| SQL injection probe | **Pass** | Probe strings in `q` and `genre` returned 200 and nothing was dropped. |
| Error handling | **Pass** | Malformed JSON returned a generic 500 with no stack trace. |
| verify-email redirect | **Pass** | A spoofed `Host` header did not change the redirect target. |
| Cookie flags | **As designed** | `HttpOnly; SameSite=lax`. `Secure` is absent only because this is the dev server; the code sets it when `NODE_ENV=production`. |

**Not dynamically tested:** the handoff-code lockout race (same pattern as the OTP counter, so likely affected), production-build behaviour (uploads, headers, `Secure` cookies), the dependency CVEs, and anything on Vercel.

## Suggested fix order
1. **F-1** (privacy leak) and **F-4** (delete cascades deposits): small, high-impact diffs.
2. **F-3** (race fixes) and **F-5** (rate limiting + atomic attempt counters).
3. **F-9** (upgrade `next`, `nodemailer`) and **F-7** (escape email HTML).
4. **F-6**, **F-2** (before any real upload hosting), **F-10**, then the rest.

## Not covered
- Live or dynamic testing, and the real Vercel/Postgres/SMTP production configuration (WAF, platform headers, DB roles).
- The branch, env vars and secrets actually deployed (I only saw the local `.env`).
- A line-by-line read of every React component.
- The `decline`, `meetup/respond`, `review/report` and `profile` route internals beyond their data-layer functions.
