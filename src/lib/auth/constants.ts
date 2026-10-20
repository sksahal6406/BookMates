export const ACCESS_TOKEN_COOKIE = "shelfshare_access"
export const REFRESH_TOKEN_COOKIE = "shelfshare_refresh"

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60 // 15 minutes
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60 // 30 days

export const EMAIL_VERIFY_TOKEN_TTL_SECONDS = 24 * 60 * 60 // 24 hours
export const PASSWORD_RESET_TOKEN_TTL_SECONDS = 60 * 60 // 1 hour

export const OTP_TTL_SECONDS = 10 * 60 // 10 minutes
export const OTP_MAX_ATTEMPTS = 5

/** At most this many codes per email+purpose in the window — each code brings its own guesses. */
export const OTP_MAX_REQUESTS_PER_WINDOW = 3
export const OTP_REQUEST_WINDOW_SECONDS = 15 * 60
