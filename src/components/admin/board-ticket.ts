export type BoardTicket = {
  id: string
  reference: string
  guestName: string
  tableLabel: string | null
  note: string | null
  status: "AWAITING_PAYMENT" | "AWAITING_BAR" | "IN_KITCHEN" | "READY" | "PAID" | "CANCELLED"
  totalAmount: number
  hasFood: boolean
  remote: boolean
  takeaway: boolean
  phone: string | null
  prepaid: boolean
  createdAt: string
  items: { name: string; kind: "DISH" | "DRINK"; quantity: number; lineAmount: number }[]
  cave?: string | null
}

type TicketRow = Omit<BoardTicket, "createdAt" | "prepaid" | "items"> & {
  createdAt: Date
  prepaidAt: Date | null
  items: BoardTicket["items"]
}

export function toBoardTicket(ticket: TicketRow): BoardTicket {
  return {
    id: ticket.id,
    reference: ticket.reference,
    guestName: ticket.guestName,
    tableLabel: ticket.tableLabel,
    note: ticket.note,
    status: ticket.status,
    totalAmount: ticket.totalAmount,
    hasFood: ticket.hasFood,
    remote: ticket.remote,
    takeaway: ticket.takeaway,
    phone: ticket.phone,
    prepaid: ticket.prepaidAt !== null,
    createdAt: ticket.createdAt.toISOString(),
    items: ticket.items.map((item) => ({ name: item.name, kind: item.kind, quantity: item.quantity, lineAmount: item.lineAmount })),
    cave: ticket.cave,
  }
}
