import "server-only"

import { auditWrite } from "@/lib/audit"
import { prisma } from "@/lib/prisma"
import { readTransaction } from "@/modules/payments/fedapay"

const REFERENCE = /^HS-[0-9A-F]{8}$/

export type PitchPaymentState = "paid" | "pending" | "failed" | "missing" | "taken"

/** Revérifie le paiement auprès de FedaPay, puis confirme la plage. Le statut dans l'URL n'est jamais utilisé. */
export async function settlePitchPayment(reference: string, transactionId?: string): Promise<PitchPaymentState> {
  const number = reference.trim().toUpperCase()
  if (!REFERENCE.test(number)) return "missing"

  const payment = await prisma.payment.findUnique({
    where: { reference: number },
    select: {
      id: true,
      status: true,
      amount: true,
      providerRef: true,
      bookingId: true,
      booking: { select: { id: true, status: true, facilityId: true, startsAt: true, endsAt: true, kind: true } },
    },
  })
  if (!payment?.bookingId || !payment.booking || payment.booking.kind !== "FACILITY_SLOT") return "missing"
  if (payment.status === "SUCCESS" && payment.booking.status === "CONFIRMED") return "paid"
  if (payment.status === "SUCCESS" && payment.booking.status === "CANCELLED") return "taken"
  if (payment.status !== "PENDING") return "failed"

  const id = payment.providerRef
  if (!id) return "pending"
  if (transactionId?.trim() && transactionId.trim() !== id) return "pending"

  const remote = await readTransaction(id)
  if (!remote) return "pending"
  if (remote.id !== id) return "pending"
  if (remote.amount !== payment.amount) {
    await failPayment(payment.id, payment.booking.id, `Montant reçu ${remote.amount} au lieu de ${payment.amount}.`)
    return "failed"
  }
  if (remote.status === "approved" || remote.status === "transferred") {
    return confirmPaid(payment.id, payment.booking, payment.amount, remote.reference ?? remote.id)
  }
  // declined et canceled restent relançables chez FedaPay : la plage attend une nouvelle tentative.
  if (remote.status === "expired") {
    await failPayment(payment.id, payment.booking.id, "Paiement expiré.")
    return "failed"
  }
  return "pending"
}

async function confirmPaid(
  paymentId: string,
  booking: { id: string; facilityId: string | null; startsAt: Date; endsAt: Date },
  amount: number,
  providerRef: string,
): Promise<PitchPaymentState> {
  if (!booking.facilityId) return "failed"
  const facilityId = booking.facilityId
  const outcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Facility WHERE id = ${facilityId} FOR UPDATE`
    const current = await tx.booking.findUnique({
      where: { id: booking.id },
      select: { status: true },
    })
    if (!current) return "missing" as const
    if (current.status === "CONFIRMED") return "paid" as const
    if (current.status !== "HOLD") return "failed" as const

    const now = new Date()
    const rows = await tx.booking.findMany({
      where: {
        facilityId,
        id: { not: booking.id },
        startsAt: { lt: booking.endsAt },
        endsAt: { gt: booking.startsAt },
        status: { in: ["CONFIRMED", "COMPLETED", "HOLD", "PENDING_VALIDATION"] },
      },
      select: { status: true, holdExpiresAt: true, kind: true },
    })
    const blocked = rows.some((row) => {
      if (row.status === "HOLD" && (!row.holdExpiresAt || row.holdExpiresAt <= now)) return false
      if (row.status === "PENDING_VALIDATION" && row.kind !== "ADMIN_BLOCK") return false
      return true
    })

    const payment = await tx.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: { status: "SUCCESS", paidAt: now, providerRef },
    })
    if (payment.count === 0) {
      const paid = await tx.payment.findUnique({ where: { id: paymentId }, select: { status: true } })
      const latest = await tx.booking.findUnique({ where: { id: booking.id }, select: { status: true } })
      if (paid?.status === "SUCCESS" && latest?.status === "CONFIRMED") return "paid" as const
      if (paid?.status === "SUCCESS" && latest?.status === "CANCELLED") return "taken" as const
      return "pending" as const
    }

    if (blocked) {
      await tx.booking.updateMany({
        where: { id: booking.id, status: "HOLD" },
        data: { status: "CANCELLED", cancelledAt: now, cancelReason: "Plage reprise après le paiement." },
      })
      await tx.paymentAttempt.create({
        data: { paymentId, status: "SUCCESS", detail: `FedaPay ${providerRef} · plage indisponible`.slice(0, 500) },
      })
      return "taken" as const
    }

    await tx.booking.updateMany({
      where: { id: booking.id, status: "HOLD" },
      data: { status: "CONFIRMED", holdExpiresAt: null },
    })
    const receipt = await tx.receipt.findUnique({ where: { paymentId }, select: { id: true } })
    if (!receipt) {
      const paymentRow = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, select: { reference: true } })
      await tx.receipt.create({ data: { number: paymentRow.reference, paymentId } })
    }
    await tx.paymentAttempt.create({ data: { paymentId, status: "SUCCESS", detail: `FedaPay ${providerRef}`.slice(0, 500) } })
    return "paid" as const
  })
  if (outcome === "paid") await auditWrite(null, "booking.paid_online", "Booking", booking.id, { provider: "fedapay", amount })
  return outcome
}

async function failPayment(paymentId: string, bookingId: string, detail: string) {
  await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: { status: "FAILED" },
    })
    await tx.booking.updateMany({
      where: { id: bookingId, status: "HOLD" },
      data: { status: "EXPIRED", cancelReason: detail.slice(0, 255) },
    })
    await tx.paymentAttempt.create({ data: { paymentId, status: "FAILED", detail: detail.slice(0, 500) } })
  })
}
