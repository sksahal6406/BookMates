// Handoff + settlement tuning. Kept in one place because these are product
// numbers that will move once real loans run through the system.

/**
 * How long a generated handoff code stays usable. Codes are minted on demand
 * (the owner clicks "generate" when the book is actually changing hands), so
 * this only has to cover a courier/friend delivery — not the whole loan.
 */
export const HANDOFF_CODE_TTL_SECONDS = 72 * 60 * 60 // 72 hours

/** Wrong entries before the code locks and the owner has to generate a new one. */
export const HANDOFF_CODE_MAX_ATTEMPTS = 5

/** 8 chars from a 31-symbol alphabet ≈ 40 bits of entropy. */
export const HANDOFF_CODE_LENGTH = 8

/**
 * Paid to the borrower as `completion_bonus` when the book comes back on or
 * before the due date. Strict: a minute late forfeits it.
 */
export const ON_TIME_BONUS_RATE = 0.1

/**
 * Paid to the owner as `lending_bonus` on every completed return, late or not
 * — they held up their end either way. Same rate as the borrower's bonus, so
 * the deal reads as "both sides earn 10% when a loan completes".
 */
export const LENDING_BONUS_RATE = 0.1

/**
 * Both bonuses mint new points, so the same two people passing one book back
 * and forth would print points indefinitely. After this many completed loans
 * between the same owner and borrower inside the window below, a return still
 * settles the deposit (and any late transfer) but pays no bonuses.
 */
export const BONUS_PAIR_LIMIT = 3
export const BONUS_PAIR_WINDOW_DAYS = 30

/**
 * Charged as `late_penalty` per *whole* day past the due date — so the first
 * day's slip costs nothing beyond the lost bonus…
 */
export const LATE_PENALTY_RATE_PER_DAY = 0.05

/** …capped here, so a late return never eats the entire deposit. */
export const LATE_PENALTY_MAX_RATE = 0.5

/**
 * Borrower cancels after the meetup is agreed: they forfeit this share of the
 * deposit, paid to the owner as `cancellation_compensation`. Before a meetup is
 * agreed, a borrower can cancel for free.
 */
export const BORROWER_CANCEL_FEE_RATE = 0.1

/**
 * Owner cancels an approved loan: they lose this many points, paid to the
 * borrower as compensation (see cancelBorrowRequest). The borrower always
 * gets their full deposit back on top of this, either way.
 */
export const OWNER_CANCEL_PENALTY_POINTS = 20

/**
 * A `requested` loan the owner never responds to is auto-cancelled (full
 * refund) after this long, so a borrower's deposit can't stay held hostage to
 * an owner who's gone quiet. See expireStaleRequests() in lib/api/books.ts.
 */
export const REQUEST_EXPIRY_DAYS = 7
