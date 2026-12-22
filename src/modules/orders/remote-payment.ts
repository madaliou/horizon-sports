import "server-only"

import { randomBytes } from "node:crypto"

import { auditWrite } from "@/lib/audit"
import { prisma } from "@/lib/prisma"
import { paymentMode, requestTmoney, tmoneyStatus } from "@/modules/payments/paygate"

/** Au-delà, une demande restée sans réponse est abandonnée (PayGate fait expirer la sienne bien avant). */
const PAYMENT_WINDOW_MS = 15 * 60 * 1000

export type RemotePaymentState = "pending" | "paid" | "failed"

type TicketForPayment = { id: string; reference: string; totalAmount: number; phone: string }

export async function openRemotePayment(ticket: TicketForPayment): Promise<{ ok: true; reference: string } | { ok: false }> {
  const reference = `PAY-${randomBytes(8).toString("hex").toUpperCase()}`
  const payment = await prisma.payment.create({
    data: { reference, serviceTicketId: ticket.id, method: "TMONEY", amount: ticket.totalAmount },
    select: { id: true },
  })
  if (paymentMode() === "simulation") {
    await prisma.paymentAttempt.create({ data: { paymentId: payment.id, status: "PENDING", detail: "Simulation : aucun vrai paiement." } })
    return { ok: true, reference }
  }
  const request = await requestTmoney({
    phone: ticket.phone.replace(/\D/g, ""),
    amount: ticket.totalAmount,
    identifier: reference,
    description: `Horizon Sports ${ticket.reference}`,
  })
  if (!request.ok) {
    await closePayment(payment.id, ticket.id, "FAILED", `Demande refusée : ${request.detail}`.slice(0, 500))
    return { ok: false }
  }
  await prisma.payment.update({ where: { id: payment.id }, data: { providerRef: request.txReference } })
  await prisma.paymentAttempt.create({ data: { paymentId: payment.id, status: "PENDING", detail: `PayGate ${request.txReference}` } })
  return { ok: true, reference }
}

/**
 * État du paiement, revérifié auprès de PayGate tant qu'il est en attente.
 * `recheck` interroge PayGate même si le paiement a été abandonné : un client peut valider en retard.
 */
export async function remotePaymentState(reference: string, recheck = false): Promise<RemotePaymentState | null> {
  const payment = await prisma.payment.findUnique({
    where: { reference },
    select: { id: true, status: true, amount: true, createdAt: true, serviceTicketId: true },
  })
  if (!payment?.serviceTicketId) return null
  if (payment.status === "SUCCESS") return "paid"
  if (payment.status !== "PENDING" && !recheck) return "failed"

  const late = Date.now() - payment.createdAt.getTime() > PAYMENT_WINDOW_MS
  if (paymentMode() === "paygate") {
    const status = await tmoneyStatus(reference)
    if (status.state === "paid") {
      if (status.amount !== undefined && status.amount !== payment.amount) {
        await closePayment(payment.id, payment.serviceTicketId, "FAILED", `Montant reçu ${status.amount} au lieu de ${payment.amount}.`)
        return "failed"
      }
      await markPaid(payment.id, payment.serviceTicketId, status.paymentReference ? `T-Money ${status.paymentReference}` : "T-Money")
      return "paid"
    }
    if (payment.status !== "PENDING") return "failed"
    if (status.state === "expired" || status.state === "cancelled") {
      await closePayment(payment.id, payment.serviceTicketId, status.state === "cancelled" ? "CANCELLED" : "FAILED", status.state === "cancelled" ? "Annulé par le client." : "Expiré.")
      return "failed"
    }
  }
  if (payment.status !== "PENDING") return "failed"
  if (late) {
    await closePayment(payment.id, payment.serviceTicketId, "FAILED", "Délai de paiement dépassé.")
    return "failed"
  }
  return "pending"
}

export async function simulateRemotePayment(reference: string, outcome: "paid" | "failed"): Promise<RemotePaymentState | null> {
  if (paymentMode() !== "simulation") return null
  const payment = await prisma.payment.findUnique({ where: { reference }, select: { id: true, status: true, serviceTicketId: true } })
  if (!payment?.serviceTicketId || payment.status !== "PENDING") return remotePaymentState(reference)
  if (outcome === "paid") await markPaid(payment.id, payment.serviceTicketId, "Simulation : paiement validé.")
  else await closePayment(payment.id, payment.serviceTicketId, "CANCELLED", "Simulation : paiement refusé.")
  return outcome
}

async function markPaid(paymentId: string, ticketId: string, detail: string) {
  const now = new Date()
  const ticket = await prisma.$transaction(async (tx) => {
    const changed = await tx.payment.updateMany({
      where: { id: paymentId, status: { not: "SUCCESS" } },
      data: { status: "SUCCESS", paidAt: now },
    })
    if (changed.count === 0) return null
    await tx.paymentAttempt.create({ data: { paymentId, status: "SUCCESS", detail } })
    // Une commande abandonnée faute de paiement revit si le client a finalement payé.
    await tx.serviceTicket.updateMany({
      where: { id: ticketId, status: { in: ["AWAITING_PAYMENT", "CANCELLED"] }, prepaidAt: null },
      data: { status: "AWAITING_BAR", prepaidAt: now, cancelledAt: null },
    })
    return tx.serviceTicket.findUnique({ where: { id: ticketId }, select: { reference: true } })
  })
  if (ticket) await auditWrite(null, "order.paid_online", "ServiceTicket", ticketId, { label: ticket.reference })
}

async function closePayment(paymentId: string, ticketId: string, status: "FAILED" | "CANCELLED", detail: string) {
  const now = new Date()
  await prisma.$transaction(async (tx) => {
    const changed = await tx.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status } })
    if (changed.count === 0) return
    await tx.paymentAttempt.create({ data: { paymentId, status, detail } })
    await tx.serviceTicket.updateMany({
      where: { id: ticketId, status: "AWAITING_PAYMENT" },
      data: { status: "CANCELLED", cancelledAt: now },
    })
  })
}
