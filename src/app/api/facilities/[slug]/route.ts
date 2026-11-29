import { NextResponse, type NextRequest } from "next/server"

import { defaultLocale, hasLocale } from "@/i18n/config"
import { AppError } from "@/lib/errors"
import { errorResponse } from "@/modules/auth/http"
import { getPublicFacility } from "@/modules/facilities/public"

export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params
    const lang = request.nextUrl.searchParams.get("lang") ?? undefined
    const facility = await getPublicFacility(slug, hasLocale(lang) ? lang : defaultLocale)
    if (!facility) throw new AppError("Installation introuvable.", 404)
    return NextResponse.json({ facility })
  } catch (error) {
    return errorResponse(error, request)
  }
}
