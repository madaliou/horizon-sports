import { NextResponse, type NextRequest } from "next/server"

import { defaultLocale, hasLocale } from "@/i18n/config"
import { errorResponse } from "@/modules/auth/http"
import { listPublicFacilities } from "@/modules/facilities/public"

export async function GET(request: NextRequest) {
  try {
    const lang = request.nextUrl.searchParams.get("lang") ?? undefined
    const facilities = await listPublicFacilities(hasLocale(lang) ? lang : defaultLocale)
    return NextResponse.json({ facilities })
  } catch (error) {
    return errorResponse(error, request)
  }
}
