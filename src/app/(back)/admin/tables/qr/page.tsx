import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { PrintSlipButton } from "@/components/admin/print-slip"
import { requirePagePermission } from "@/lib/auth/session"
import { listAdminSpots } from "@/modules/orders/spots"
import { tableQr } from "@/modules/orders/table-qr"

export const metadata: Metadata = { title: "QR codes des tables" }

export default function TableQrPage({ searchParams }: { searchParams: Promise<{ table?: string | string[] }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <QrSheet searchParams={searchParams} />
    </Suspense>
  )
}

async function QrSheet({ searchParams }: { searchParams: Promise<{ table?: string | string[] }> }) {
  await requirePagePermission("order.manage")
  const { table } = await searchParams
  const only = typeof table === "string" ? table : null
  const spots = (await listAdminSpots()).filter((spot) => spot.active && (!only || spot.id === only))
  const cards = await Promise.all(spots.map(async (spot) => ({ spot, qr: await tableQr(spot.token) })))
  const single = only !== null

  return (
    <div className="mx-auto w-full max-w-4xl bg-white px-4 py-6 text-[#1e2a4a] print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
        {cards.length > 0 ? <PrintSlipButton /> : null}
        {single ? (
          <Link href="/admin/tables/qr" className="text-sm underline decoration-line underline-offset-4">
            Toutes les tables
          </Link>
        ) : null}
        <Link href="/admin/tables" className="text-sm underline decoration-line underline-offset-4">
          Retour aux tables
        </Link>
        <p className="basis-full text-base text-[#3d4559]">
          {single
            ? cards.length > 0
              ? `Carte de la table « ${cards[0].spot.name} ». Imprimez-la et posez-la sur la table.`
              : "Cette table n’existe plus ou elle est masquée : son QR code ne permet pas de commander."
            : "Une carte par table visible. Découpez et posez chaque carte sur sa table."}
        </p>
      </div>
      {single ? (
        cards.map(({ spot, qr }) => (
          <section
            key={spot.id}
            className="mx-auto flex max-w-sm flex-col items-center rounded-3xl border border-[#1e2a4a]/20 px-8 py-10 text-center print:mt-10"
          >
            <p className="text-xs tracking-[0.18em] uppercase">Horizon Sports</p>
            <p className="mt-2 font-display text-4xl leading-tight">{spot.name}</p>
            <div className="mt-5 w-64 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qr.svg }} />
            <p className="mt-5 text-lg">Scannez pour commander depuis votre table.</p>
            <p className="text-sm text-[#5c6478]">Scan to order from your table.</p>
          </section>
        ))
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 print:grid-cols-3 print:gap-3">
          {cards.map(({ spot, qr }) => (
            <li key={spot.id} className="flex break-inside-avoid flex-col items-center rounded-2xl border border-[#1e2a4a]/20 px-4 py-5 text-center">
              <p className="text-[11px] tracking-[0.16em] uppercase">Horizon Sports</p>
              <p className="mt-1 font-display text-2xl leading-tight">{spot.name}</p>
              <div className="mt-3 w-40 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qr.svg }} />
              <p className="mt-3 text-sm">Scannez pour commander depuis votre table.</p>
              <p className="text-xs text-[#5c6478]">Scan to order from your table.</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
