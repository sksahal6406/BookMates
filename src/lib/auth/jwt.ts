import { SignJWT, jwtVerify } from "jose"
import { ACCESS_TOKEN_TTL_SECONDS } from "./constants"

const secret = process.env.AUTH_JWT_SECRET

if (!secret) {
  throw new Error("AUTH_JWT_SECRET is not set")
}

const encodedSecret = new TextEncoder().encode(secret)

export interface AccessTokenPayload {
  sub: string
  email: string
}

export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(encodedSecret)
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, encodedSecret)
    if (!payload.sub || typeof payload.email !== "string") return null
    return { sub: payload.sub, email: payload.email }
  } catch {
    return null
  }
}
