"use client"

import { useActionState } from "react"

import { BilingualField } from "@/components/admin/bilingual-field"
import { addPrice, addSchedule, updateFacility, type FormState } from "@/modules/facilities/actions"

const field = "h-11 rounded-lg border border-line bg-background px-3 text-sm"
const label = "flex flex-col gap-1 text-sm"

export function FacilityForm({
  facility,
}: {
  facility: {
    id: string
    slug: string
    name: string
    nameEn: string
    description: string
    descriptionEn: string
    usageConditions: string
    usageConditionsEn: string
    capacity: string
    status: "ACTIVE" | "MAINTENANCE" | "CLOSED"
    isPublic: boolean
  }
}) {
  const [state, action, pending] = useActionState(updateFacility, null as FormState)
  return (
    <form action={action} className="flex max-w-3xl flex-col gap-5">
      <input type="hidden" name="id" value={facility.id} />
      <input type="hidden" name="slug" value={facility.slug} />
      <BilingualField label="Nom" name="name" fr={facility.name} en={facility.nameEn} required />
      <BilingualField
        label="Description"
        name="description"
        fr={facility.description}
        en={facility.descriptionEn}
        rows={4}
      />
      <BilingualField
        label="Conditions d’usage"
        name="usageConditions"
        fr={facility.usageConditions}
        en={facility.usageConditionsEn}
        rows={3}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Capacité
          <input name="capacity" inputMode="numeric" defaultValue={facility.capacity} className={field} />
        </label>
        <label className={label}>
          Statut
          <select name="status" defaultValue={facility.status} className={field}>
            <option value="ACTIVE">Ouverte</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="CLOSED">Fermée</option>
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isPublic" defaultChecked={facility.isPublic} />
        Visible sur la vitrine
      </label>
      {state && "error" in state ? <p className="text-sm text-accent">{state.error}</p> : null}
      {state && "ok" in state ? <p className="text-sm text-accent">Enregistré.</p> : null}
      <button type="submit" disabled={pending} className="h-11 w-fit cursor-pointer rounded-full bg-[#1e2a4a] px-5 text-sm text-[#f6edd0] disabled:opacity-60">
        Enregistrer
      </button>
    </form>
  )
}

export function ScheduleForm({ facilityId, slug }: { facilityId: string; slug: string }) {
  const [state, action, pending] = useActionState(addSchedule, null as FormState)
  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
      <input type="hidden" name="facilityId" value={facilityId} />
      <input type="hidden" name="slug" value={slug} />
      <label className={label}>
        Jour
        <select name="dayOfWeek" className={field} defaultValue="1">
          <option value="1">Lundi</option>
          <option value="2">Mardi</option>
          <option value="3">Mercredi</option>
          <option value="4">Jeudi</option>
          <option value="5">Vendredi</option>
          <option value="6">Samedi</option>
          <option value="7">Dimanche</option>
        </select>
      </label>
      <label className={label}>
        Ouvre
        <input name="opensAt" type="time" required className={field} />
      </label>
      <label className={label}>
        Ferme
        <input name="closesAt" type="time" required className={field} />
      </label>
      <button type="submit" disabled={pending} className="h-11 cursor-pointer rounded-full bg-[#1e2a4a] px-4 text-sm text-[#f6edd0] disabled:opacity-60">
        Ajouter
      </button>
      {state && "error" in state ? <p className="text-sm text-accent sm:col-span-4">{state.error}</p> : null}
    </form>
  )
}

export function PriceForm({ facilityId, slug }: { facilityId: string; slug: string }) {
  const [state, action, pending] = useActionState(addPrice, null as FormState)
  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_10rem_auto] sm:items-end">
      <input type="hidden" name="facilityId" value={facilityId} />
      <input type="hidden" name="slug" value={slug} />
      <label className={label}>
        Libellé en français
        <input name="label" required lang="fr" className={field} />
      </label>
      <label className={label}>
        Libellé en anglais
        <input name="labelEn" lang="en" className={field} />
      </label>
      <label className={label}>
        Montant en F CFA
        <input name="amount" required inputMode="numeric" min={0} step={1} className={field} />
      </label>
      <button type="submit" disabled={pending} className="h-11 cursor-pointer rounded-full bg-[#1e2a4a] px-4 text-sm text-[#f6edd0] disabled:opacity-60">
        Ajouter
      </button>
      {state && "error" in state ? <p className="text-sm text-accent sm:col-span-4">{state.error}</p> : null}
    </form>
  )
}
