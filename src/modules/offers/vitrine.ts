import "server-only"

import type { Locale } from "@/i18n/config"
import { listPoolOffers } from "@/modules/offers/pool"
import { listGymPlans } from "@/modules/subscriptions/plans"

export type PriceLine = { label: string; amount: number }

// Tous les montants affichés sur la vitrine pour la salle et la piscine, lus en base.
export async function getOfferPricing(lang: Locale) {
  const [plans, pool] = await Promise.all([listGymPlans(lang), listPoolOffers(lang)])
  return {
    gymSessions: plans
      .filter((plan) => plan.sessionCount === 1)
      .map((plan): PriceLine => ({ label: plan.name, amount: plan.price })),
    memberships: plans.filter((plan) => plan.sessionCount === null),
    pool: pool.map((offer): PriceLine => ({ label: offer.name, amount: offer.amount })),
  }
}
