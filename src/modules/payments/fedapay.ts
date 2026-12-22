import "server-only"

import { getEnv } from "@/lib/env"

export type FedaPayMode = "fedapay" | "off"

type Transaction = {
  id: string
  status: string
  amount: number
  reference?: string
}

/** Sans clé secrète, le paiement en ligne est fermé. */
export function fedapayMode(): FedaPayMode {
  return getEnv().FEDAPAY_SECRET_KEY ? "fedapay" : "off"
}

function apiBase() {
  return getEnv().FEDAPAY_ENV === "live" ? "https://api.fedapay.com" : "https://sandbox-api.fedapay.com"
}

function secret() {
  const key = getEnv().FEDAPAY_SECRET_KEY
  if (!key) throw new Error("FEDAPAY_SECRET_KEY manquante")
  return key
}

async function fedapayFetch(path: string, init?: RequestInit) {
  const response = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secret()}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  })
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null
  return { ok: response.ok, status: response.status, body }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null
}

function parseTransaction(body: Record<string, unknown> | null): Transaction | null {
  if (!body) return null
  const raw = asRecord(body["v1/transaction"]) ?? asRecord(body.transaction) ?? body
  const id = raw.id === undefined || raw.id === null ? "" : String(raw.id)
  const status = typeof raw.status === "string" ? raw.status : ""
  const amount = Number(raw.amount)
  if (!id || !status || !Number.isFinite(amount)) return null
  return {
    id,
    status,
    amount,
    reference: typeof raw.reference === "string" ? raw.reference : undefined,
  }
}

/** En sandbox, le téléphone togolais verrouille le drapeau et bloque les numéros de test béninois. */
function checkoutCustomer(input: { firstName: string; lastName: string; phone: string; country: string }) {
  const customer: Record<string, unknown> = {
    firstname: input.firstName,
    lastname: input.lastName,
  }
  if (getEnv().FEDAPAY_ENV === "live") {
    customer.phone_number = { number: input.phone, country: input.country }
  }
  return customer
}

function readTokenUrl(body: Record<string, unknown> | null) {
  if (!body) return null
  if (typeof body.url === "string" && body.url.startsWith("https://")) return body.url
  const nested = asRecord(body.token) ?? asRecord(body["v1/token"])
  return typeof nested?.url === "string" && nested.url.startsWith("https://") ? nested.url : null
}

export async function createCheckout(input: {
  amount: number
  description: string
  callbackUrl: string
  firstName: string
  lastName: string
  phone: string
  country: string
}): Promise<{ ok: true; transactionId: string; payUrl: string } | { ok: false; detail: string }> {
  try {
    const created = await fedapayFetch("/v1/transactions", {
      method: "POST",
      body: JSON.stringify({
        description: input.description,
        amount: input.amount,
        currency: { iso: "XOF" },
        callback_url: input.callbackUrl,
        customer: checkoutCustomer(input),
      }),
    })
    const transaction = parseTransaction(created.body)
    if (!created.ok || !transaction) {
      return { ok: false, detail: `création HTTP ${created.status}` }
    }
    const token = await fedapayFetch(`/v1/transactions/${transaction.id}/token`, { method: "POST" })
    const payUrl = readTokenUrl(token.body)
    if (!token.ok || !payUrl) return { ok: false, detail: `lien HTTP ${token.status}` }
    return { ok: true, transactionId: transaction.id, payUrl }
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : "Erreur réseau" }
  }
}

export const createGymCheckout = createCheckout

export async function readTransaction(id: string): Promise<Transaction | null> {
  try {
    const result = await fedapayFetch(`/v1/transactions/${encodeURIComponent(id)}`)
    if (!result.ok) return null
    return parseTransaction(result.body)
  } catch {
    return null
  }
}
