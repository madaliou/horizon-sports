import "server-only"

import { randomBytes } from "node:crypto"

import { auditWrite } from "@/lib/audit"
import { getEnv } from "@/lib/env"
import { prisma } from "@/lib/prisma"
import { createCheckout, readTransaction } from "@/modules/payments/fedapay"
import { paymentMode, tmoneyStatus } from "@/modules/payments/paygate"

/** Au-delà, une demande T-Money restée sans réponse est abandonnée (PayGate fait expirer la sienne bien avant). */
const PAYMENT_WINDOW_MS = 15 * 60 * 1000

export type RemotePaymentState = "pending" | "paid" | "failed"

type TicketForPayment = {
  id: string
  reference: string
  totalAmount: number
  phone: string
  national: string
  country: string
  locale: "fr" | "en"
}

export async function openRemotePayment(ticket: TicketForPayment): Promise<{ ok: true; reference: string; payUrl: string } | { ok: false }> {
  const reference = `PAY-${randomBytes(8).toString("hex").toUpperCase()}`
  const payment = await prisma.payment.create({
    data: { reference, serviceTicketId: ticket.id, method: "FEDAPAY", amount: ticket.totalAmount },
    select: { id: true },
  })
  const prefix = ticket.locale === "en" ? "/en" : ""
  const checkout = await createCheckout({
    amount: ticket.totalAmount,
    description: `Horizon Sports · ${ticket.reference} · ${reference}`,
    callbackUrl: `${getEnv().APP_URL}${prefix}/paiement/commande?ref=${reference}`,
    firstName: ticket.phone,
    lastName: ticket.phone,
    phone: ticket.national,
    country: ticket.country,
  })
  if (!checkout.ok) {
    await closePayment(payment.id, ticket.id, "FAILED", checkout.detail.slice(0, 500))
    return { ok: false }
  }
  await prisma.payment.update({ where: { id: payment.id }, data: { providerRef: checkout.transactionId } })
  await prisma.paymentAttempt.create({ data: { paymentId: payment.id, status: "PENDING", detail: `FedaPay ${checkout.transactionId}` } })
  return { ok: true, reference, payUrl: checkout.payUrl }
}

/**
 * État du paiement, revérifié auprès du prestataire tant qu'il est en attente.
 * `recheck` interroge le prestataire même si le paiement a été abandonné : un client peut valider en retard.
 */
export async function remotePaymentState(reference: string, recheck = false, transactionId?: string): Promise<RemotePaymentState | null> {
  const payment = await prisma.payment.findUnique({
    where: { reference },
    select: { id: true, status: true, amount: true, method: true, providerRef: true, createdAt: true, serviceTicketId: true },
  })
  if (!payment?.serviceTicketId) return null
  if (payment.status === "SUCCESS") return "paid"
  if (payment.status !== "PENDING" && !recheck) return "failed"
  if (payment.method === "FEDAPAY") {
    if (transactionId?.trim() && payment.providerRef && transactionId.trim() !== payment.providerRef) return "pending"
    return settleFedapay(payment, recheck)
  }
  return settleTmoney(payment, reference, recheck)
}

export async function orderPaymentView(reference: string) {
  const payment = await prisma.payment.findUnique({
    where: { reference },
    select: { serviceTicket: { select: { reference: true } } },
  })
  return payment?.serviceTicket?.reference ?? null
}

export async function simulateRemotePayment(reference: string, outcome: "paid" | "failed"): Promise<RemotePaymentState | null> {
  if (paymentMode() !== "simulation") return null
  const payment = await prisma.payment.findUnique({ where: { reference }, select: { id: true, status: true, method: true, serviceTicketId: true } })
  if (!payment?.serviceTicketId || payment.method !== "TMONEY" || payment.status !== "PENDING") return remotePaymentState(reference)
  if (outcome === "paid") await markPaid(payment.id, payment.serviceTicketId, "Simulation : paiement validé.")
  else await closePayment(payment.id, payment.serviceTicketId, "CANCELLED", "Simulation : paiement refusé.")
  return outcome
}

async function settleFedapay(
  payment: { id: string; status: string; amount: number; providerRef: string | null; serviceTicketId: string | null },
  recheck: boolean,
): Promise<RemotePaymentState> {
  if (!payment.serviceTicketId) return "failed"
  const id = payment.providerRef
  if (!id) return payment.status === "PENDING" ? "pending" : "failed"
  const remote = await readTransaction(id)
  if (!remote) return payment.status === "PENDING" ? "pending" : "failed"
  if (remote.id !== id) return "pending"
  if (remote.amount !== payment.amount) {
    await closePayment(payment.id, payment.serviceTicketId, "FAILED", `Montant reçu ${remote.amount} au lieu de ${payment.amount}.`)
    return "failed"
  }
  if (remote.status === "approved" || remote.status === "transferred") {
    await markPaid(payment.id, payment.serviceTicketId, `FedaPay ${remote.reference ?? remote.id}`)
    return "paid"
  }
  if (remote.status === "expired") {
    await closePayment(payment.id, payment.serviceTicketId, "FAILED", "Paiement expiré.")
    return "failed"
  }
  if (payment.status !== "PENDING" && !recheck) return "failed"
  return "pending"
}

async function settleTmoney(
  payment: { id: string; status: string; amount: number; createdAt: Date; serviceTicketId: string | null },
  reference: string,
  recheck: boolean,
): Promise<RemotePaymentState> {
  if (!payment.serviceTicketId) return "failed"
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
  return recheck || payment.status === "PENDING" ? "pending" : "failed"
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
