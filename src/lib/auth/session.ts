import { cookies } from "next/headers"
import { verifyAccessToken } from "./jwt"
import { ACCESS_TOKEN_COOKIE } from "./constants"

export async function getSessionUser(): Promise<{ id: string; email: string } | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value
  if (!token) return null

  const payload = await verifyAccessToken(token)
  if (!payload) return null

  return { id: payload.sub, email: payload.email }
}
