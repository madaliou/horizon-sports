import "server-only"

import { getEnv } from "@/lib/env"

const API = "https://paygateglobal.com/api"

export type PaymentMode = "paygate" | "simulation" | "off"

/** Sans clé PayGate, le paiement est simulé en développement et fermé en production. */
export function paymentMode(): PaymentMode {
  if (getEnv().PAYGATE_API_KEY) return "paygate"
  return process.env.NODE_ENV === "production" ? "off" : "simulation"
}

type PayRequest = { phone: string; amount: number; identifier: string; description: string }

/** Envoie la demande de paiement T-Money sur le téléphone du client. status 0 = demande enregistrée, pas encore payée. */
export async function requestTmoney(request: PayRequest): Promise<{ ok: true; txReference: string } | { ok: false; detail: string }> {
  try {
    const response = await fetch(`${API}/v1/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auth_token: getEnv().PAYGATE_API_KEY,
        phone_number: request.phone,
        amount: request.amount,
        identifier: request.identifier,
        description: request.description,
        network: "TMONEY",
      }),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    })
    const body = (await response.json().catch(() => null)) as { tx_reference?: string | number; status?: number } | null
    if (response.ok && body?.status === 0 && body.tx_reference !== undefined) return { ok: true, txReference: String(body.tx_reference) }
    return { ok: false, detail: `HTTP ${response.status} · status ${body?.status ?? "?"}` }
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : "Erreur réseau" }
  }
}

export type TmoneyState = { state: "paid" | "pending" | "expired" | "cancelled" | "unknown"; paymentReference?: string; amount?: number }

/** Statut réel côté PayGate, à consulter avant toute validation : la notification PayGate n'est pas signée. */
export async function tmoneyStatus(identifier: string): Promise<TmoneyState> {
  try {
    const response = await fetch(`${API}/v2/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auth_token: getEnv().PAYGATE_API_KEY, identifier }),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    })
    const body = (await response.json().catch(() => null)) as { status?: number; payment_reference?: string; amount?: number | string } | null
    if (!response.ok || !body) return { state: "unknown" }
    const states: Record<number, TmoneyState["state"]> = { 0: "paid", 2: "pending", 4: "expired", 6: "cancelled" }
    return {
      state: states[body.status ?? -1] ?? "unknown",
      paymentReference: body.payment_reference || undefined,
      amount: body.amount === undefined ? undefined : Number(body.amount),
    }
  } catch {
    return { state: "unknown" }
  }
}
