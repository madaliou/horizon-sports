import { jwtVerify } from "jose"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { localePath, type Locale } from "@/i18n/config"
import { ACCESS_COOKIE } from "@/lib/auth/constants"

const misplacedPaymentReturns: Record<string, string> = {
  "/connexion/paiement/abonnement": "/paiement/abonnement",
  "/connexion/paiement/commande": "/paiement/commande",
  "/connexion/paiement/reservation": "/paiement/reservation",
  "/connexion/paiement/piscine": "/paiement/piscine",
  "/connexion/en/paiement/abonnement": "/en/paiement/abonnement",
  "/connexion/en/paiement/commande": "/en/paiement/commande",
  "/connexion/en/paiement/reservation": "/en/paiement/reservation",
  "/connexion/en/paiement/piscine": "/en/paiement/piscine",
  "/en/connexion/paiement/abonnement": "/en/paiement/abonnement",
  "/en/connexion/paiement/commande": "/en/paiement/commande",
  "/en/connexion/paiement/reservation": "/en/paiement/reservation",
  "/en/connexion/paiement/piscine": "/en/paiement/piscine",
  "/fr/connexion/paiement/abonnement": "/paiement/abonnement",
  "/fr/connexion/paiement/commande": "/paiement/commande",
  "/fr/connexion/paiement/reservation": "/paiement/reservation",
  "/fr/connexion/paiement/piscine": "/paiement/piscine",
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const paymentReturn = misplacedPaymentReturns[pathname.endsWith("/") ? pathname.slice(0, -1) : pathname]
  if (paymentReturn) {
    const url = request.nextUrl.clone()
    url.pathname = paymentReturn
    return NextResponse.redirect(url)
  }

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
