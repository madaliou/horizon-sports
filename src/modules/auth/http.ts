import { NextResponse } from "next/server"

import { ACCESS_COOKIE, ACCESS_MAX_AGE_SECONDS, REFRESH_COOKIE, REFRESH_MAX_AGE_SECONDS } from "@/lib/auth/constants"
import { AppError } from "@/lib/errors"
import { logger } from "@/lib/logger"

import type { IssuedSession } from "./service"

function cookieBase() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  }
}

export function sessionResponse(session: IssuedSession) {
  const response = NextResponse.json({
    user: session.user,
  })
  response.cookies.set(ACCESS_COOKIE, session.accessToken, {
    ...cookieBase(),
    maxAge: ACCESS_MAX_AGE_SECONDS,
  })
  response.cookies.set(REFRESH_COOKIE, session.refreshToken, {
    ...cookieBase(),
    maxAge: REFRESH_MAX_AGE_SECONDS,
  })
  return response
}

export function clearSessionResponse() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(ACCESS_COOKIE, "", { ...cookieBase(), maxAge: 0 })
  response.cookies.set(REFRESH_COOKIE, "", { ...cookieBase(), maxAge: 0 })
  return response
}

export function errorResponse(error: unknown, request?: Request) {
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }
  const context = request ? { method: request.method, path: new URL(request.url).pathname } : undefined
  logger.exception("request.failed", error, context)
  return NextResponse.json({ error: "Erreur interne." }, { status: 500 })
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined
  const match = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined
}

export function requestMeta(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")
  const ip = forwarded?.split(",")[0]?.trim() || "local"
  return {
    ip: ip.slice(0, 64),
    userAgent: request.headers.get("user-agent")?.slice(0, 255) ?? null,
  }
}
