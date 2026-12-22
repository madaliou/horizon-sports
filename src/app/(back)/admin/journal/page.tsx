import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { requirePagePermission } from "@/lib/auth/session"
import { listJournal } from "@/modules/audit/journal"

export const metadata: Metadata = { title: "Journal" }

export default function JournalPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <Journal />
    </Suspense>
  )
}

async function Journal() {
  await requirePagePermission("audit.view")
  const entries = await listJournal()
  return (
    <>
      <AdminHeading
        title="Journal"
        lede="Chaque action de l’administration, avec le nom de la personne et l’heure."
      />
      {entries.length === 0 ? (
        <p className="text-base text-[#1e2a4a]">Aucune action enregistrée pour le moment.</p>
      ) : (
        <ul className="flex flex-col">
          {entries.map((entry) => (
            <li key={entry.id} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[1fr_auto] sm:items-baseline">
              <span>
                <span className="block text-base text-[#1e2a4a]">{entry.action}</span>
                {entry.detail ? <span className="mt-0.5 block text-sm text-[#6b645c]">{entry.detail}</span> : null}
              </span>
              <span className="text-sm text-[#1e2a4a]">
                {entry.actor}
                <span className="mt-0.5 block text-xs text-[#6b645c] sm:text-right">{entry.when}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
