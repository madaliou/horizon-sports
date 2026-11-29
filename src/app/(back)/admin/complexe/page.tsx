import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminHeading } from "@/components/admin/admin-frame"
import { requirePagePermission } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"

import { ProfileForm } from "./profile-form"

export const metadata: Metadata = {
  title: "Le complexe",
}

export default function ComplexPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <ComplexEditor />
    </Suspense>
  )
}

async function ComplexEditor() {
  await requirePagePermission("settings.manage")
  const profile = await prisma.complexProfile.findUnique({ where: { id: "default" } })
  if (!profile) {
    return <p>La fiche du complexe est absente. Relancez le seed.</p>
  }
  return (
    <>
      <AdminHeading
        title="Le complexe"
        lede="Ces champs alimentent le pied de page, le contact et la page À propos. Un champ vide reste inédit sur la vitrine. Un texte anglais vide reprend le français sur /en."
      />
      <ProfileForm
        profile={{
          name: profile.name,
          legalName: profile.legalName ?? "",
          slogan: profile.slogan ?? "",
          sloganEn: profile.sloganEn ?? "",
          description: profile.description ?? "",
          descriptionEn: profile.descriptionEn ?? "",
          email: profile.email ?? "",
          phone: profile.phone ?? "",
          address: profile.address ?? "",
          city: profile.city ?? "",
          country: profile.country ?? "",
          timezone: profile.timezone ?? "",
        }}
      />
    </>
  )
}
