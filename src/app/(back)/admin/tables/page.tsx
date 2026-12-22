import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { requirePagePermission } from "@/lib/auth/session"
import { listAdminSpots } from "@/modules/orders/spots"
import { tableQr } from "@/modules/orders/table-qr"

import { CreateSpotForm, SpotRow } from "./forms"

export const metadata: Metadata = { title: "Tables" }

export default function TablesPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <TablesDesk />
    </Suspense>
  )
}

async function TablesDesk() {
  await requirePagePermission("order.manage")
  const spots = await listAdminSpots()
  const visible = spots.filter((spot) => spot.active).length
  const rows = await Promise.all(spots.map(async (spot) => ({ spot, qr: await tableQr(spot.token) })))
  return (
    <>
      <AdminHeading
        title="Tables"
        lede="Chaque table porte le nom d’un site touristique du Togo et son propre QR code. En le scannant, le client commande sur place et paie à la fin. Sans QR code, il commande à distance et paie d’abord par T-Money."
      />
      <CreateSpotForm />
      {spots.length === 0 ? (
        <p className="text-base text-[#1e2a4a]">Aucune table. Ajoutez un site pour commencer.</p>
      ) : (
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl text-[#1e2a4a]">Vos tables</h2>
              <p className="text-base text-[#3d4559] tabular-nums">
                {spots.length} {spots.length > 1 ? "tables" : "table"} · {visible} {visible > 1 ? "visibles" : "visible"}
              </p>
            </div>
            <Link href="/admin/tables/qr" target="_blank" className="inline-flex h-11 items-center rounded-full bg-[#1e2a4a] px-5 text-base text-[#fffdf8]">
              Imprimer les QR codes
            </Link>
          </div>
          <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {rows.map(({ spot, qr }, index) => (
              <SpotRow key={spot.id} spot={spot} qr={qr} position={index + 1} first={index === 0} last={index === rows.length - 1} />
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
