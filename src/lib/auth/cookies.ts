import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
} from "./constants"

export { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE }

interface CookieSetter {
  set: (name: string, value: string, options?: Record<string, unknown>) => void
}

const isProd = process.env.NODE_ENV === "production"

export function setAuthCookies(
  store: CookieSetter,
  { accessToken, refreshToken }: { accessToken: string; refreshToken: string }
) {
  store.set(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_TTL_SECONDS,
  })
  store.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: REFRESH_TOKEN_TTL_SECONDS,
  })
}

export function clearAuthCookies(store: CookieSetter) {
  store.set(ACCESS_TOKEN_COOKIE, "", { httpOnly: true, secure: isProd, sameSite: "lax", path: "/", maxAge: 0 })
  store.set(REFRESH_TOKEN_COOKIE, "", { httpOnly: true, secure: isProd, sameSite: "lax", path: "/api/auth", maxAge: 0 })
}
