import "server-only"

import { auditWrite } from "@/lib/audit"
import { prisma } from "@/lib/prisma"
import { readTransaction } from "@/modules/payments/fedapay"

const REFERENCE = /^HS-[0-9A-F]{8}$/

export type GymPaymentState = "paid" | "pending" | "failed" | "missing"

/** Revérifie le paiement auprès de FedaPay, puis active l'abonnement. Le statut dans l'URL n'est jamais utilisé. */
export async function settleGymPayment(reference: string, transactionId?: string): Promise<GymPaymentState> {
  const number = reference.trim().toUpperCase()
  if (!REFERENCE.test(number)) return "missing"

  const payment = await prisma.payment.findUnique({
    where: { reference: number },
    select: {
      id: true,
      status: true,
      amount: true,
      providerRef: true,
      subscriptionId: true,
      subscription: { select: { id: true, status: true, plan: { select: { durationDays: true } } } },
    },
  })
  if (!payment?.subscriptionId || !payment.subscription) return "missing"
  if (payment.status === "SUCCESS" && payment.subscription.status === "ACTIVE") return "paid"
  if (payment.status !== "PENDING") return "failed"

  const id = payment.providerRef
  if (!id) return "pending"
  if (transactionId?.trim() && transactionId.trim() !== id) return "pending"

  const remote = await readTransaction(id)
  if (!remote) return "pending"
  if (remote.id !== id) return "pending"
  if (remote.amount !== payment.amount) {
    await failPayment(payment.id, payment.subscription.id, `Montant reçu ${remote.amount} au lieu de ${payment.amount}.`)
    return "failed"
  }
  if (remote.status === "approved" || remote.status === "transferred") {
    await activate(payment.id, payment.subscription.id, payment.amount, payment.subscription.plan.durationDays, remote.reference ?? remote.id)
    return "paid"
  }
  // declined et canceled restent relançables chez FedaPay : l'abonnement attend une nouvelle tentative.
  if (remote.status === "expired") {
    await failPayment(payment.id, payment.subscription.id, "Paiement expiré.")
    return "failed"
  }
  return "pending"
}

async function activate(paymentId: string, subscriptionId: string, amount: number, durationDays: number, providerRef: string) {
  const startsAt = new Date()
  const endsAt = new Date(startsAt)
  endsAt.setDate(endsAt.getDate() + durationDays)
  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: { status: "SUCCESS", paidAt: startsAt, providerRef },
    })
    if (payment.count === 0) return
    await tx.subscription.updateMany({
      where: { id: subscriptionId, status: "PENDING_PAYMENT" },
      data: { status: "ACTIVE", startsAt, endsAt, pricePaid: amount },
    })
    const receipt = await tx.receipt.findUnique({ where: { paymentId }, select: { id: true } })
    if (!receipt) {
      const paymentRow = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, select: { reference: true } })
      await tx.receipt.create({ data: { number: paymentRow.reference, paymentId } })
    }
    await tx.paymentAttempt.create({ data: { paymentId, status: "SUCCESS", detail: `FedaPay ${providerRef}`.slice(0, 500) } })
  })
  await auditWrite(null, "subscription.paid_online", "Subscription", subscriptionId, { provider: "fedapay" })
}

async function failPayment(paymentId: string, subscriptionId: string, detail: string) {
  await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: { status: "FAILED" },
    })
    await tx.subscription.updateMany({
      where: { id: subscriptionId, status: "PENDING_PAYMENT" },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    })
    await tx.paymentAttempt.create({ data: { paymentId, status: "FAILED", detail: detail.slice(0, 500) } })
  })
}
