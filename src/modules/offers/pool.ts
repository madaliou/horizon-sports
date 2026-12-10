import "server-only"

import { connection } from "next/server"

import { pick, type Locale } from "@/i18n/config"
import { prisma } from "@/lib/prisma"

// Le code désigne la nature de l'offre (ce que la visite crée en base). Le prix et le libellé viennent de la base.
export const poolOfferKinds = {
  ADULT: "entry",
  CHILD: "entry",
  GROUP: "group",
  EVENT: "event",
} as const

export type PoolOfferCode = keyof typeof poolOfferKinds
export type PoolOfferKind = (typeof poolOfferKinds)[PoolOfferCode]

export type PoolOffer = {
  code: PoolOfferCode
  kind: PoolOfferKind
  amount: number
  name: string
  nameEn: string | null
}

const CODES = Object.keys(poolOfferKinds) as PoolOfferCode[]

function isPoolOfferCode(code: string): code is PoolOfferCode {
  return code in poolOfferKinds
}

async function loadPoolOffers(): Promise<PoolOffer[]> {
  await connection()
  const rows = await prisma.priceRule.findMany({
    where: {
      active: true,
      code: { in: CODES },
      facility: { code: "POOL", deletedAt: null },
    },
    select: { code: true, amount: true, label: true, labelEn: true },
  })
  return rows
    .flatMap((row) =>
      row.code && isPoolOfferCode(row.code)
        ? [{ code: row.code, kind: poolOfferKinds[row.code], amount: row.amount, name: row.label, nameEn: row.labelEn }]
        : [],
    )
    .sort((a, b) => CODES.indexOf(a.code) - CODES.indexOf(b.code))
}

export async function listPoolOffers(lang: Locale) {
  const offers = await loadPoolOffers()
  return offers.map((offer) => ({
    code: offer.code,
    kind: offer.kind,
    amount: offer.amount,
    name: pick(lang, offer.name, offer.nameEn),
  }))
}

export async function poolOffer(code: string): Promise<PoolOffer | null> {
  if (!isPoolOfferCode(code)) return null
  const offers = await loadPoolOffers()
  return offers.find((offer) => offer.code === code) ?? null
}
