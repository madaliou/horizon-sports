import { NextResponse } from "next/server"

import type { Prisma } from "@prisma/client"

import { prisma } from "@/lib/prisma"
import { remotePaymentState } from "@/modules/orders/remote-payment"

/**
 * Notification de paiement PayGate. Elle n'est pas signée : on ne s'y fie jamais,
 * on revérifie le statut auprès de PayGate avant de valider la commande.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const identifier = typeof body?.identifier === "string" ? body.identifier : ""
  const txReference = body?.tx_reference === undefined ? "" : String(body.tx_reference)
  if (!/^PAY-[A-F0-9]{16}$/.test(identifier) || !txReference) return NextResponse.json({ ok: false }, { status: 400 })

  const eventId = txReference.slice(0, 120)
  const known = await prisma.paymentWebhookEvent.findUnique({ where: { provider_eventId: { provider: "paygate", eventId } } })
  const event =
    known ??
    (await prisma.paymentWebhookEvent
      .create({ data: { provider: "paygate", eventId, payload: body as Prisma.InputJsonValue } })
      .catch(() => null))

  try {
    const state = await remotePaymentState(identifier, true)
    if (event) {
      await prisma.paymentWebhookEvent.update({
        where: { id: event.id },
        data: { status: "PROCESSED", processedAt: new Date(), error: state === null ? "Paiement inconnu." : null },
      })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (event) {
      await prisma.paymentWebhookEvent.update({
        where: { id: event.id },
        data: { status: "FAILED", error: (error instanceof Error ? error.message : "Erreur").slice(0, 500) },
      })
    }
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
