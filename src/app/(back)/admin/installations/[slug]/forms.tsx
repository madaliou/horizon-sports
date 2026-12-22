"use client"

import { useActionState } from "react"

import { BilingualField } from "@/components/admin/bilingual-field"
import {
  addActivity,
  addPrice,
  addSchedule,
  updateActivity,
  updateFacility,
  updatePrice,
  updateSchedule,
  type FormState,
} from "@/modules/facilities/actions"

const field = "h-11 rounded-lg border border-line bg-background px-3 text-sm"
const label = "flex flex-col gap-1 text-sm"
const saveClass = "h-11 cursor-pointer rounded-full bg-[#3b6ba8] px-4 text-sm text-[#fffdf8] disabled:opacity-60"

function FormAlert({ state }: { state: FormState }) {
  if (!state) return null
  if ("error" in state) return <p className="text-sm text-accent">{state.error}</p>
  return <p className="text-sm text-accent">Enregistré.</p>
}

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
    lengthMeters: string
    widthMeters: string
    surface: string
    surfaceEn: string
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
          Longueur (m)
          <input name="lengthMeters" inputMode="decimal" defaultValue={facility.lengthMeters} className={field} />
        </label>
        <label className={label}>
          Largeur (m)
          <input name="widthMeters" inputMode="decimal" defaultValue={facility.widthMeters} className={field} />
        </label>
      </div>
      <BilingualField label="Revêtement" name="surface" fr={facility.surface} en={facility.surfaceEn} />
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
      <FormAlert state={state} />
      <button type="submit" disabled={pending} className={`${saveClass} w-fit`}>
        Enregistrer
      </button>
    </form>
  )
}

function DaySelect({ name, defaultValue }: { name: string; defaultValue: string }) {
  return (
    <select name={name} className={field} defaultValue={defaultValue}>
      <option value="1">Lundi</option>
      <option value="2">Mardi</option>
      <option value="3">Mercredi</option>
      <option value="4">Jeudi</option>
      <option value="5">Vendredi</option>
      <option value="6">Samedi</option>
      <option value="7">Dimanche</option>
    </select>
  )
}

export function ScheduleRow({
  facilityId,
  slug,
  id,
  dayOfWeek,
  opensAt,
  closesAt,
}: {
  facilityId: string
  slug: string
  id: string
  dayOfWeek: number
  opensAt: string
  closesAt: string
}) {
  const [state, action, pending] = useActionState(updateSchedule, null as FormState)
  return (
    <form action={action} className="grid gap-3 border-b border-line py-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="facilityId" value={facilityId} />
      <input type="hidden" name="slug" value={slug} />
      <label className={label}>
        Jour
        <DaySelect name="dayOfWeek" defaultValue={String(dayOfWeek)} />
      </label>
      <label className={label}>
        Ouvre
        <input name="opensAt" type="time" required defaultValue={opensAt} className={field} />
      </label>
      <label className={label}>
        Ferme
        <input name="closesAt" type="time" required defaultValue={closesAt} className={field} />
      </label>
      <button type="submit" disabled={pending} className={saveClass}>
        Enregistrer
      </button>
      <FormAlert state={state} />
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
        <DaySelect name="dayOfWeek" defaultValue="1" />
      </label>
      <label className={label}>
        Ouvre
        <input name="opensAt" type="time" required className={field} />
      </label>
      <label className={label}>
        Ferme
        <input name="closesAt" type="time" required className={field} />
      </label>
      <button type="submit" disabled={pending} className={saveClass}>
        Ajouter
      </button>
      {state && "error" in state ? <p className="text-sm text-accent sm:col-span-4">{state.error}</p> : null}
    </form>
  )
}

export function PriceRow({
  facilityId,
  slug,
  id,
  labelFr,
  labelEn,
  amount,
  durationMinutes,
  active,
}: {
  facilityId: string
  slug: string
  id: string
  labelFr: string
  labelEn: string
  amount: number
  durationMinutes: string
  active: boolean
}) {
  const [state, action, pending] = useActionState(updatePrice, null as FormState)
  return (
    <form action={action} className="grid gap-3 border-b border-line py-3 sm:grid-cols-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="facilityId" value={facilityId} />
      <input type="hidden" name="slug" value={slug} />
      <label className={label}>
        Libellé en français
        <input name="label" required lang="fr" defaultValue={labelFr} className={field} />
      </label>
      <label className={label}>
        Libellé en anglais
        <input name="labelEn" lang="en" defaultValue={labelEn} className={field} />
      </label>
      <label className={label}>
        Montant en F CFA
        <input name="amount" required inputMode="numeric" min={0} step={1} defaultValue={String(amount)} className={field} />
      </label>
      <label className={label}>
        Durée (minutes)
        <input name="durationMinutes" inputMode="numeric" defaultValue={durationMinutes} className={field} />
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="active" defaultChecked={active} />
        Publié
      </label>
      <button type="submit" disabled={pending} className={`${saveClass} w-fit`}>
        Enregistrer
      </button>
      <FormAlert state={state} />
    </form>
  )
}

export function PriceForm({ facilityId, slug }: { facilityId: string; slug: string }) {
  const [state, action, pending] = useActionState(addPrice, null as FormState)
  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_8rem_8rem_auto] sm:items-end">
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
        Montant
        <input name="amount" required inputMode="numeric" min={0} step={1} className={field} />
      </label>
      <label className={label}>
        Minutes
        <input name="durationMinutes" inputMode="numeric" className={field} />
      </label>
      <button type="submit" disabled={pending} className={saveClass}>
        Ajouter
      </button>
      {state && "error" in state ? <p className="text-sm text-accent sm:col-span-5">{state.error}</p> : null}
    </form>
  )
}

export function ActivityRow({
  facilityId,
  slug,
  id,
  name,
  nameEn,
  description,
  descriptionEn,
  durationMinutes,
  price,
  active,
}: {
  facilityId: string
  slug: string
  id: string
  name: string
  nameEn: string
  description: string
  descriptionEn: string
  durationMinutes: string
  price: string
  active: boolean
}) {
  const [state, action, pending] = useActionState(updateActivity, null as FormState)
  return (
    <form action={action} className="flex flex-col gap-3 border-b border-line py-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="facilityId" value={facilityId} />
      <input type="hidden" name="slug" value={slug} />
      <BilingualField label="Nom" name="name" fr={name} en={nameEn} required />
      <BilingualField label="Description" name="description" fr={description} en={descriptionEn} rows={2} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          Durée (minutes)
          <input name="durationMinutes" inputMode="numeric" defaultValue={durationMinutes} className={field} />
        </label>
        <label className={label}>
          Montant en F CFA
          <input name="price" inputMode="numeric" defaultValue={price} className={field} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={active} />
        Publiée
      </label>
      <button type="submit" disabled={pending} className={`${saveClass} w-fit`}>
        Enregistrer
      </button>
      <FormAlert state={state} />
    </form>
  )
}

export function ActivityForm({ facilityId, slug }: { facilityId: string; slug: string }) {
  const [state, action, pending] = useActionState(addActivity, null as FormState)
  return (
    <form action={action} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="facilityId" value={facilityId} />
      <input type="hidden" name="slug" value={slug} />
      <BilingualField label="Nom" name="name" fr="" en="" required />
      <BilingualField label="Description" name="description" fr="" en="" rows={2} />
      <div className="grid gap-3 sm:grid-cols-[8rem_10rem_auto] sm:items-end">
        <label className={label}>
          Minutes
          <input name="durationMinutes" inputMode="numeric" className={field} />
        </label>
        <label className={label}>
          Montant
          <input name="price" inputMode="numeric" className={field} />
        </label>
        <button type="submit" disabled={pending} className={saveClass}>
          Ajouter
        </button>
      </div>
      {state && "error" in state ? <p className="text-sm text-accent">{state.error}</p> : null}
    </form>
  )
}
