import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { requirePagePermission } from "@/lib/auth/session"
import { listPayments, parsePaymentListQuery } from "@/modules/payments/list"

import { PaymentsTable } from "./payments-table"

export const metadata: Metadata = {
  title: "Paiements",
}

type Search = Promise<{ q?: string; page?: string; taille?: string; tri?: string; sens?: string; statut?: string }>

export default function PaymentsPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <PaymentList searchParams={searchParams} />
    </Suspense>
  )
}

async function PaymentList({ searchParams }: { searchParams: Search }) {
  await requirePagePermission("payment.view")
  const query = parsePaymentListQuery(await searchParams)
  const { payments, total, pages, page } = await listPayments(query)

  return (
    <>
      <AdminHeading
        title="Paiements"
        lede="Toutes les transactions : FedaPay, caisse et autres encaissements. Cherchez une référence, un numéro de transaction ou un téléphone."
      />
      <PaymentsTable
        payments={payments}
        view={{ q: query.q, size: query.size, sort: query.sort, dir: query.dir, status: query.status, page, pages, total }}
      />
    </>
  )
}
