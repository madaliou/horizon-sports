import { NextResponse } from "next/server"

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
    return NextResponse.json(
      tickets.map((ticket) => ({
        id: ticket.id,
        reference: ticket.reference,
        guestName: ticket.guestName,
        tableLabel: ticket.tableLabel,
        note: ticket.note,
        status: ticket.status,
        totalAmount: ticket.totalAmount,
        hasFood: ticket.hasFood,
        createdAt: ticket.createdAt.toISOString(),
        items: ticket.items.map((item) => ({
          name: item.name,
          kind: item.kind,
          quantity: item.quantity,
          lineAmount: item.lineAmount,
        })),
        cave: caveCaption(ticket.items, hints),
      })),
    )
  } catch (error) {
    return errorResponse(error, request)
  }
}
