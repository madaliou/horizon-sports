import type { Metadata } from "next"
import Link from "next/link"
import { Suspense, type ReactNode } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { requirePagePermission } from "@/lib/auth/session"
import { getPricingOverview } from "@/modules/pricing/admin"

import { PriceRow } from "./price-row"

export const metadata: Metadata = {
  title: "Tarifs",
}

export default function AdminPricingPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <Pricing />
    </Suspense>
  )
}

async function Pricing() {
  await requirePagePermission("settings.manage")
  const { pitches, poolSlug, poolLines, gymPlans } = await getPricingOverview()

  return (
    <>
      <AdminHeading
        title="Tarifs"
        lede="Tous les prix du complexe au même endroit. Un changement s’affiche tout de suite sur la vitrine et sert au prochain paiement."
      />
      <p className="-mt-4 mb-8 max-w-2xl text-base leading-7 text-[#1e2a4a]">
        Montants entiers en francs CFA, sans virgule (par exemple 25000 ou 25 000). Décocher « Publié » retire le prix de la vitrine.{" "}
        <Link href="/tarifs" className="underline decoration-line underline-offset-4">
          Voir la page Tarifs
        </Link>
      </p>

      <div className="flex max-w-4xl flex-col gap-10">
        <Section
          title="Terrains"
          text="Prix d’un créneau de 1 h 30. Gardez un seul tarif publié par terrain : sinon la réservation ne peut pas choisir le prix."
        >
          {pitches.length === 0 ? <p className="text-sm text-muted">Aucun terrain réservable.</p> : null}
          {pitches.map((pitch) => (
            <div key={pitch.id} className="mb-6 last:mb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl">{pitch.name}</h3>
                <Link
                  href={`/admin/installations/${pitch.slug}`}
                  className="text-sm text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4"
                >
                  Ajouter ou retirer un tarif
                </Link>
              </div>
              {pitch.activeCount !== 1 ? (
                <p role="note" className="mt-2 rounded-lg bg-[#fbf6e4] px-3 py-2 text-sm text-[#1e2a4a]">
                  {pitch.activeCount === 0
                    ? "Aucun tarif publié : la vitrine affiche « Tarif non publié » et une réservation est enregistrée à 0 F CFA."
                    : "Plusieurs tarifs publiés : une réservation est enregistrée à 0 F CFA. Ne gardez qu’un tarif publié."}
                </p>
              ) : null}
              <div className="mt-1">
                {pitch.lines.map((line) => (
                  <PriceRow key={line.id} kind="rule" activeLabel="Publié" {...line} />
                ))}
              </div>
            </div>
          ))}
        </Section>

        <Section title="Piscine" text="Entrée individuelle, groupe et événement. Il n’y a pas de créneau à réserver.">
          {poolLines.length === 0 ? (
            <p className="text-sm text-muted">Aucun tarif de piscine en base.</p>
          ) : (
            <div>
              {poolLines.map((line) => (
                <PriceRow key={line.id} kind="rule" activeLabel="Publié" {...line} />
              ))}
            </div>
          )}
          {poolSlug ? (
            <p className="mt-3 text-sm">
              <Link
                href={`/admin/installations/${poolSlug}`}
                className="text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4"
              >
                Libellés français et anglais
              </Link>
            </p>
          ) : null}
        </Section>

        <Section title="Salle de gym" text="Séances et abonnements. Une formule non proposée n’apparaît plus à la vente.">
          {gymPlans.length === 0 ? (
            <p className="text-sm text-muted">Aucune formule en base. Elles se créent à la première visite de la page d’accueil.</p>
          ) : (
            <div>
              {gymPlans.map((plan) => (
                <PriceRow
                  key={plan.id}
                  kind="plan"
                  id={plan.id}
                  label={plan.name}
                  detail={plan.detail}
                  amount={plan.price}
                  active={plan.active}
                  activeLabel="Proposée"
                />
              ))}
            </div>
          )}
        </Section>
      </div>
    </>
  )
}

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-surface p-5 ring-1 ring-ink/10 md:p-6">
      <h2 className="font-display text-3xl leading-none">{title}</h2>
      <p className="mt-2 mb-4 text-base leading-7 text-[#1e2a4a]">{text}</p>
      {children}
    </section>
  )
}
