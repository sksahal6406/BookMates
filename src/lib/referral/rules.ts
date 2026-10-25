// Client-safe referral constants — mirrored in the UI, server is the source
// of truth. No DB or Node imports here (see src/lib/points/rules.ts for the
// same convention).

/** Paid to both the referred user and the referrer, once, on payout. */
export const REFERRAL_POINTS = 20

/**
 * Lifetime cap on paid-out referrals per referrer. Generous for a genuine
 * power user, but bounds how much a single account can extract by farming
 * signups — paired with the "must list a first real book" payout gate in
 * src/lib/referral/award.ts, which is the main anti-abuse mechanism.
 */
export const REFERRAL_MAX_PAYOUTS_PER_REFERRER = 20
