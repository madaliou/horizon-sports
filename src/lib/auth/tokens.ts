import "server-only"

import { SignJWT, jwtVerify } from "jose"

import { getEnv } from "@/lib/env"

import { REFRESH_MAX_AGE_SECONDS } from "./constants"

export type AccessPayload = { sub: string }
export type RefreshPayload = { sub: string; jti: string; familyId: string }

function accessKey() {
  return new TextEncoder().encode(getEnv().JWT_ACCESS_SECRET)
}

function refreshKey() {
  return new TextEncoder().encode(getEnv().JWT_REFRESH_SECRET)
}

export async function signAccessToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(accessKey())
}

export async function signRefreshToken(input: {
  userId: string
  jti: string
  familyId: string
}): Promise<string> {
  return new SignJWT({ familyId: input.familyId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(input.userId)
    .setJti(input.jti)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(refreshKey())
}

export async function readAccessToken(token: string): Promise<AccessPayload | null> {
  try {
    const { payload } = await jwtVerify(token, accessKey())
    if (!payload.sub) return null
    return { sub: payload.sub }
  } catch {
    return null
  }
}

export async function readRefreshToken(token: string): Promise<RefreshPayload | null> {
  try {
    const { payload } = await jwtVerify(token, refreshKey())
    const familyId = payload.familyId
    if (!payload.sub || !payload.jti || typeof familyId !== "string") return null
    return { sub: payload.sub, jti: payload.jti, familyId }
  } catch {
    return null
  }
}

export function refreshExpiry(): Date {
  return new Date(Date.now() + REFRESH_MAX_AGE_SECONDS * 1000)
}
