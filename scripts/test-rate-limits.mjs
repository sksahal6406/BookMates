// Checks the rate limiter against a RUNNING dev server (default http://localhost:3000)
// after the `rate_limits` migration has been applied to the database that server uses.
//   node scripts/test-rate-limits.mjs
// It creates no users or other data: it only calls /api/auth/signin and
// /api/auth/reset-password with made-up emails. Each run uses fresh random
// "client IPs" (x-forwarded-for) and emails, so reruns don't collide.

import assert from "node:assert/strict"

const BASE = process.env.BASE_URL ?? "http://localhost:3000"
const rnd = () => Math.random().toString(36).slice(2, 10)
const fakeIp = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`

async function post(path, body, ip) {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  })
  return { status: res.status, retryAfter: res.headers.get("retry-after") }
}

// 1. Per-email signin limit: 5 wrong passwords allowed, the 6th is blocked.
{
  const email = `rl-${rnd()}@example.com`, ip = fakeIp()
  const statuses = []
  for (let i = 0; i < 7; i++) statuses.push((await post("/api/auth/signin", { email, password: "wrong" }, ip)).status)
  console.log("signin, same email x7      :", statuses.join(" "))
  assert.deepEqual(statuses.slice(0, 5), [401, 401, 401, 401, 401], "first 5 attempts should be normal 401s")
  assert.deepEqual(statuses.slice(5), [429, 429], "6th and 7th attempt should be 429")
}

// 2. Per-IP signin limit: 20 attempts (each a different email) allowed, the 21st is blocked.
{
  const ip = fakeIp()
  const statuses = []
  for (let i = 0; i < 22; i++) statuses.push((await post("/api/auth/signin", { email: `rl-${rnd()}@example.com`, password: "wrong" }, ip)).status)
  console.log("signin, same IP x22        :", statuses.join(" "))
  assert.ok(statuses.slice(0, 20).every((s) => s === 401), "first 20 from one IP should be normal 401s")
  assert.ok(statuses.slice(20).every((s) => s === 429), "21st+ from one IP should be 429")
}

// 3. A different IP is not affected by someone else's limit.
{
  const r = await post("/api/auth/signin", { email: `rl-${rnd()}@example.com`, password: "wrong" }, fakeIp())
  console.log("signin, fresh IP           :", r.status)
  assert.equal(r.status, 401, "an unrelated caller must not be blocked")
}

// 4. reset-password: 3 per email per window, then 429 with a Retry-After header.
{
  const email = `rl-${rnd()}@example.com`, ip = fakeIp()
  const results = []
  for (let i = 0; i < 4; i++) results.push(await post("/api/auth/reset-password", { email }, ip))
  console.log("reset-password, same email :", results.map((r) => r.status).join(" "), `(Retry-After on 429: ${results[3].retryAfter}s)`)
  assert.deepEqual(results.slice(0, 3).map((r) => r.status), [200, 200, 200])
  assert.equal(results[3].status, 429)
  assert.ok(Number(results[3].retryAfter) > 0, "429 should carry a Retry-After header")
}

console.log("ok - rate limits behave as expected")
