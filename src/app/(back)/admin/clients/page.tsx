import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { requirePagePermission } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"

export const metadata: Metadata = {
  title: "Clients",
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <ClientList />
    </Suspense>
  )
}

async function ClientList() {
  await requirePagePermission("customer.view")
  const customers = await prisma.customer.findMany({
    where: { deletedAt: null },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: { id: true, code: true, firstName: true, lastName: true, email: true, phone: true, status: true },
  })
  return (
    <>
      <AdminHeading
        title="Clients"
        lede="Les fiches déjà enregistrées. La création depuis l’accueil et les bénéficiaires arrivent à l’étape clients."
      />
      {customers.length === 0 ? (
        <p className="text-base text-[#1e2a4a]">Aucun client.</p>
      ) : (
        <ul className="flex flex-col">
          {customers.map((customer) => (
            <li key={customer.id} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[1fr_auto] sm:items-baseline">
              <span>
                <span className="font-display text-2xl">
                  {customer.firstName} {customer.lastName}
                </span>
                <span className="mt-1 block text-base text-[#1e2a4a]">
                  {customer.email ?? "E-mail non renseigné"}
                  {customer.phone ? ` · ${customer.phone}` : ""}
                </span>
              </span>
              <span className="text-base text-[#1e2a4a]">
                {customer.code} · {customer.status === "ACTIVE" ? "Actif" : "Inactif"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
