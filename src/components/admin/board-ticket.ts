export type BoardTicket = {
  id: string
  reference: string
  guestName: string
  tableLabel: string | null
  note: string | null
  status: "AWAITING_BAR" | "IN_KITCHEN" | "READY" | "PAID" | "CANCELLED"
  totalAmount: number
  hasFood: boolean
  createdAt: string
  items: { name: string; kind: "DISH" | "DRINK"; quantity: number; lineAmount: number }[]
  cave?: string | null
}

export function toBoardTicket(ticket: Omit<BoardTicket, "createdAt"> & { createdAt: Date }): BoardTicket {
  return {
    ...ticket,
    createdAt: ticket.createdAt.toISOString(),
    items: ticket.items.map((item) => ({ name: item.name, kind: item.kind, quantity: item.quantity, lineAmount: item.lineAmount })),
  }
}
