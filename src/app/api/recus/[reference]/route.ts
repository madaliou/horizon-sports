import { NextResponse, type NextRequest } from "next/server"

import { defaultLocale, hasLocale, type Locale } from "@/i18n/config"
import { getPublicReceipt, normalizeReference, receiptDocument } from "@/modules/bookings/receipt"

type Params = Promise<{ reference: string }>

export async function GET(request: NextRequest, { params }: { params: Params }) {
  const { reference } = await params
  const requested = request.nextUrl.searchParams.get("lang") ?? undefined
  const locale: Locale = hasLocale(requested) ? requested : defaultLocale
  const receipt = await getPublicReceipt(reference, locale)
  if (!receipt) return new NextResponse(null, { status: 404 })
  const number = normalizeReference(reference)
  return new NextResponse(receiptDocument(receipt, locale), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="recu-${number}.html"`,
      "Cache-Control": "private, no-store",
    },
  })
}
