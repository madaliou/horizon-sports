export const poolOffers = [
  { code: "ADULT", amount: 2000, name: "Entrée adulte", nameEn: "Adult entry", kind: "entry" },
  { code: "CHILD", amount: 1000, name: "Entrée enfant", nameEn: "Child entry", kind: "entry" },
  { code: "GROUP", amount: 15000, name: "Groupe", nameEn: "Group", kind: "group" },
  { code: "EVENT", amount: 25000, name: "Événement", nameEn: "Event", kind: "event" },
] as const

export type PoolOfferCode = (typeof poolOffers)[number]["code"]

export function poolOffer(code: string) {
  return poolOffers.find((offer) => offer.code === code) ?? null
}
