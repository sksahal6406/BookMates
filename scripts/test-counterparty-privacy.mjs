// Regression test: the other party on a loan must never receive an email or a
// saved location. Run with:  node scripts/test-counterparty-privacy.mjs
// (Node 22.6+/24 can import the .ts file directly; serialize.ts only has type imports.)

import assert from "node:assert/strict"
import { toPublicTransaction } from "../src/lib/auth/serialize.ts"

const profile = (id) => ({
  id,
  email: `${id}@example.com`,
  passwordHash: "hash",
  emailVerified: true,
  name: id,
  avatarUrl: null,
  bio: null,
  pointsBalance: 500,
  totalLent: 0,
  totalBorrowed: 0,
  ratingAvg: null,
  ratingCount: 0,
  isVerified: false,
  latitude: 23.0301,
  longitude: 72.5602,
  areaLabel: "Home",
  locationUpdatedAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
})

const out = toPublicTransaction({
  id: "t1",
  owner: profile("owner"),
  borrower: profile("borrower"),
  book: { id: "b1", title: "T", latitude: 23.03, longitude: 72.56 },
})

const FORBIDDEN = ["email", "passwordHash", "emailVerified", "latitude", "longitude", "areaLabel", "locationUpdatedAt", "pointsBalance"]
for (const side of ["owner", "borrower"]) {
  for (const key of FORBIDDEN) {
    assert.ok(!(key in out[side]), `${side}.${key} must not be in a transaction response`)
  }
  assert.equal(out[side].name, side, `${side}.name should still be present`)
}
for (const key of ["latitude", "longitude"]) {
  assert.ok(!(key in out.book), `book.${key} must not be in a transaction response`)
}
// Belt and braces: the raw values must not appear anywhere in the serialised output.
const json = JSON.stringify(out)
for (const secret of ["owner@example.com", "borrower@example.com", "23.0301", "72.5602"]) {
  assert.ok(!json.includes(secret), `"${secret}" leaked into the response`)
}
console.log("ok - counterparty privacy: no email or location in transaction output")
