import "server-only"

import { auditWrite } from "@/lib/audit"
import { prisma } from "@/lib/prisma"
import { readTransaction } from "@/modules/payments/fedapay"

const REFERENCE = /^HS-[0-9A-F]{8}$/

export type PoolPaymentState = "paid" | "pending" | "failed" | "missing"

/** Revérifie le paiement auprès de FedaPay, puis ouvre l'accès piscine. Le statut dans l'URL n'est jamais utilisé. */
export async function settlePoolPayment(reference: string, transactionId?: string): Promise<PoolPaymentState> {
  const number = reference.trim().toUpperCase()
  if (!REFERENCE.test(number)) return "missing"

  const payment = await prisma.payment.findUnique({
    where: { reference: number },
    select: {
      id: true,
      status: true,
      amount: true,
      providerRef: true,
      poolEntryId: true,
      poolGroupVisitId: true,
      poolEventId: true,
      poolEntry: { select: { status: true } },
      poolGroupVisit: { select: { status: true } },
      poolEvent: { select: { validationStatus: true } },
    },
  })
  if (!payment || !(payment.poolEntryId || payment.poolGroupVisitId || payment.poolEventId)) return "missing"
  if (payment.status === "SUCCESS" && poolOpen(payment)) return "paid"
  if (payment.status !== "PENDING") return "failed"

  const id = payment.providerRef
  if (!id) return "pending"
  if (transactionId?.trim() && transactionId.trim() !== id) return "pending"

  const remote = await readTransaction(id)
  if (!remote) return "pending"
  if (remote.id !== id) return "pending"
  if (remote.amount !== payment.amount) {
    await failPayment(payment.id, `Montant reçu ${remote.amount} au lieu de ${payment.amount}.`)
    return "failed"
  }
  if (remote.status === "approved" || remote.status === "transferred") {
    await activate(payment.id, remote.reference ?? remote.id)
    return "paid"
  }
  // declined et canceled restent relançables chez FedaPay : l'accès attend une nouvelle tentative.
  if (remote.status === "expired") {
    await failPayment(payment.id, "Paiement expiré.")
    return "failed"
  }
  return "pending"
}

function poolOpen(payment: {
  poolEntry: { status: string } | null
  poolGroupVisit: { status: string } | null
  poolEvent: { validationStatus: string } | null
}) {
  if (payment.poolEntry) return payment.poolEntry.status === "EXPECTED" || payment.poolEntry.status === "ADMITTED"
  if (payment.poolGroupVisit) return payment.poolGroupVisit.status === "EXPECTED" || payment.poolGroupVisit.status === "ADMITTED"
  if (payment.poolEvent) return payment.poolEvent.validationStatus !== "REJECTED"
  return false
}

async function activate(paymentId: string, providerRef: string) {
  const paidAt = new Date()
  const activated = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: { status: "SUCCESS", paidAt, providerRef },
    })
    if (payment.count === 0) return false
    const row = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: { reference: true, poolEntryId: true, poolGroupVisitId: true, poolEventId: true },
    })
    if (row.poolEntryId) {
      await tx.poolEntry.updateMany({ where: { id: row.poolEntryId, status: "CANCELLED" }, data: { status: "EXPECTED" } })
    }
    if (row.poolGroupVisitId) {
      await tx.poolGroupVisit.updateMany({ where: { id: row.poolGroupVisitId, status: "CANCELLED" }, data: { status: "EXPECTED" } })
    }
    if (row.poolEventId) {
      await tx.poolEvent.updateMany({ where: { id: row.poolEventId, validationStatus: "REJECTED" }, data: { validationStatus: "NOT_REQUIRED" } })
    }
    const receipt = await tx.receipt.findUnique({ where: { paymentId }, select: { id: true } })
    if (!receipt) await tx.receipt.create({ data: { number: row.reference, paymentId } })
    await tx.paymentAttempt.create({ data: { paymentId, status: "SUCCESS", detail: `FedaPay ${providerRef}`.slice(0, 500) } })
    return true
  })
  if (activated) await auditWrite(null, "pool.paid_online", "Payment", paymentId, { provider: "fedapay" })
}

async function failPayment(paymentId: string, detail: string) {
  await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: { status: "FAILED" },
    })
    await tx.paymentAttempt.create({ data: { paymentId, status: "FAILED", detail: detail.slice(0, 500) } })
  })
}
