import { jwtVerify } from "jose"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { localePath, type Locale } from "@/i18n/config"
import { ACCESS_COOKIE } from "@/lib/auth/constants"

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return (await hasSession(request)) ? NextResponse.next() : redirectToLogin(request, "fr")
  }

  if (pathname === "/fr" || pathname.startsWith("/fr/")) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice(3) || "/"
    return NextResponse.redirect(url, 308)
  }

  if (pathname === "/en" || pathname.startsWith("/en/")) {
    if (pathname === "/en/compte" && !(await hasSession(request))) return redirectToLogin(request, "en")
    return NextResponse.next()
  }

  if (pathname === "/compte" && !(await hasSession(request))) return redirectToLogin(request, "fr")

  const url = request.nextUrl.clone()
  url.pathname = `/fr${pathname === "/" ? "" : pathname}`
  return NextResponse.rewrite(url)
}

async function hasSession(request: NextRequest) {
  const token = request.cookies.get(ACCESS_COOKIE)?.value
  const secret = process.env.JWT_ACCESS_SECRET
  if (!token || !secret) return false
  try {
    await jwtVerify(token, new TextEncoder().encode(secret))
    return true
  } catch {
    return false
  }
}

function redirectToLogin(request: NextRequest, lang: Locale) {
  const url = request.nextUrl.clone()
  url.pathname = localePath(lang, "/connexion")
  url.search = ""
  url.searchParams.set("next", request.nextUrl.pathname)
  const response = NextResponse.redirect(url)
  response.cookies.delete(ACCESS_COOKIE)
  return response
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
}
