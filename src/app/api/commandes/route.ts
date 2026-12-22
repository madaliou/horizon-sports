import { NextResponse } from "next/server"

import { toBoardTicket } from "@/components/admin/board-ticket"
import { AppError } from "@/lib/errors"
import { getAuthContext } from "@/lib/auth/session"
import { errorResponse } from "@/modules/auth/http"
import { listBarTickets, listKitchenTickets, listServiceTickets } from "@/modules/orders/service"
import { bottleHints, caveCaption } from "@/modules/stock/service"

export async function GET(request: Request) {
  try {
    const auth = await getAuthContext()
    if (!auth?.permissions.has("order.manage")) throw new AppError("Authentification requise.", 401)
    const board = new URL(request.url).searchParams.get("board")
    const tickets = board === "kitchen" ? await listKitchenTickets() : board === "service" ? await listServiceTickets() : await listBarTickets()
    const hints = board === "kitchen" || board === "service" ? {} : await bottleHints(tickets.flatMap((ticket) => ticket.items.map((item) => item.name)))
    return NextResponse.json(tickets.map((ticket) => toBoardTicket({ ...ticket, cave: caveCaption(ticket.items, hints) })))
  } catch (error) {
    return errorResponse(error, request)
  }
}
