import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { ChangePasswordForm } from "@/components/auth/change-password-form"
import { dictionaryFor } from "@/i18n/dictionaries"
import { accountDisplayName } from "@/lib/auth/display"
import { getAccountIdentity } from "@/lib/auth/identity"
import { requireStaff } from "@/lib/auth/session"

export const metadata: Metadata = {
  title: "Profil",
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <Profile />
    </Suspense>
  )
}

async function Profile() {
  const auth = await requireStaff()
  const identity = await getAccountIdentity(auth.id)
  return (
    <>
      <AdminHeading title="Profil" lede="Compte utilisé pour cette session." />
      <section className="flex max-w-xl items-center gap-4 rounded-2xl bg-[#fffdf8] p-5 ring-1 ring-[#1e2a4a]/10">
        <span
          className="grid size-16 shrink-0 place-items-center rounded-full bg-[#1e2a4a] text-xl text-[#f6edd0] ring-2 ring-[#c9a44a]"
          aria-hidden
        >
          {identity.initials}
        </span>
        <div className="min-w-0">
          <p className="font-display text-3xl leading-none">{accountDisplayName(identity)}</p>
          <p className="mt-2 text-sm text-muted">{identity.roleLabel}</p>
          <p className="mt-1 truncate text-sm">{identity.email}</p>
        </div>
      </section>
      <section className="mt-6 max-w-xl rounded-2xl bg-[#fffdf8] p-5 ring-1 ring-[#1e2a4a]/10">
        <ChangePasswordForm labels={dictionaryFor("fr").auth.password} />
      </section>
    </>
  )
}
