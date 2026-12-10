"use client"

import { useActionState } from "react"

import { BilingualField } from "@/components/admin/bilingual-field"
import { updateComplexProfile, type ProfileState } from "@/modules/settings/actions"

const field = "h-11 rounded-lg border border-line bg-background px-3 text-sm"
const label = "flex flex-col gap-1 text-sm"

export type ProfileValues = {
  name: string
  legalName: string
  slogan: string
  sloganEn: string
  description: string
  descriptionEn: string
  email: string
  phone: string
  address: string
  city: string
  country: string
  timezone: string
}

export function ProfileForm({ profile }: { profile: ProfileValues }) {
  const [state, action, pending] = useActionState(updateComplexProfile, null as ProfileState)
  return (
    <form action={action} className="flex max-w-3xl flex-col gap-5">
      <label className={label}>
        Nom
        <input name="name" required defaultValue={profile.name} className={field} />
      </label>
      <label className={label}>
        Raison sociale
        <input name="legalName" defaultValue={profile.legalName} className={field} />
      </label>
      <BilingualField label="Slogan" name="slogan" fr={profile.slogan} en={profile.sloganEn} />
      <BilingualField
        label="Description"
        name="description"
        fr={profile.description}
        en={profile.descriptionEn}
        rows={4}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          E-mail
          <input name="email" type="email" defaultValue={profile.email} className={field} />
        </label>
        <label className={label}>
          Téléphone
          <input name="phone" defaultValue={profile.phone} className={field} />
        </label>
        <label className={label}>
          Adresse
          <input name="address" defaultValue={profile.address} className={field} />
        </label>
        <label className={label}>
          Ville
          <input name="city" defaultValue={profile.city} className={field} />
        </label>
        <label className={label}>
          Pays
          <input name="country" defaultValue={profile.country} className={field} />
        </label>
        <label className={label}>
          Fuseau horaire
          <input name="timezone" placeholder="Continent/Ville" defaultValue={profile.timezone} className={field} />
        </label>
      </div>
      <p className="text-sm text-muted">Le fuseau reste vide tant qu’il n’est pas choisi. Les réservations en dépendront.</p>
      {state && "error" in state ? <p className="text-sm text-accent">{state.error}</p> : null}
      {state && "ok" in state ? <p className="text-sm text-accent">Enregistré. La vitrine reprend ces informations.</p> : null}
      <button type="submit" disabled={pending} className="h-11 w-fit cursor-pointer rounded-full bg-[#1e2a4a] px-5 text-sm text-[#f6edd0] disabled:opacity-60">
        Enregistrer
      </button>
    </form>
  )
}
