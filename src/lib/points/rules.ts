// Points rules shared by the client (form hints, borrow gate) and the server
// (validation, borrow enforcement). Client-safe: no DB or Node imports.
// The server is the source of truth — these numbers are only mirrored in the UI.

/** Smallest deposit an owner can set on a book. */
export const MIN_DEPOSIT_POINTS = 100

/** Largest deposit an owner can set on a book. */
export const MAX_DEPOSIT_POINTS = 200

/** A borrower needs at least this balance before they can request any book. */
export const MIN_POINTS_TO_BORROW = 100
