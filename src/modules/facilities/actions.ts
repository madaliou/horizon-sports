"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { auditWrite } from "@/lib/audit"
import { requirePagePermission } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"

const blank = (max: number) => z.string().trim().max(max).transform((value) => (value === "" ? null : value))

const facilitySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().trim().min(1, "Le nom est requis.").max(160),
  nameEn: blank(160),
  description: blank(4000),
  descriptionEn: blank(4000),
  usageConditions: blank(4000),
  usageConditionsEn: blank(4000),
  capacity: z
    .string()
    .trim()
    .transform((value) => (value === "" ? null : Number(value)))
    .refine((value) => value === null || (Number.isInteger(value) && value > 0), "La capacité est un entier positif."),
  status: z.enum(["ACTIVE", "MAINTENANCE", "CLOSED"]),
  isPublic: z.enum(["on", "off"]).optional(),
})

const scheduleSchema = z
  .object({
    facilityId: z.string().min(1),
    slug: z.string().min(1),
    dayOfWeek: z.coerce.number().int().min(1).max(7),
    opensAt: z.string().regex(/^\d{2}:\d{2}$/, "Heure d’ouverture invalide."),
    closesAt: z.string().regex(/^\d{2}:\d{2}$/, "Heure de fermeture invalide."),
  })
  .refine((value) => value.opensAt < value.closesAt, "La fermeture doit être après l’ouverture.")

const priceSchema = z.object({
  facilityId: z.string().min(1),
  slug: z.string().min(1),
  label: z.string().trim().min(1, "Le libellé est requis.").max(160),
  labelEn: blank(160),
  amount: z.coerce.number().int("Le montant est un nombre entier de francs.").min(0).max(100_000_000),
})

const removeSchema = z.object({
  facilityId: z.string().min(1),
  slug: z.string().min(1),
  id: z.string().min(1),
})

export type FormState = { error: string } | { ok: true } | null

function clock(value: string) {
  const [hours, minutes] = value.split(":").map(Number)
  return new Date(Date.UTC(1970, 0, 1, hours, minutes, 0))
}

function refresh(slug: string) {
  revalidatePath("/[lang]", "layout")
  revalidatePath("/admin/installations")
  revalidatePath(`/admin/installations/${slug}`)
  revalidatePath("/admin")
}

export async function updateFacility(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("settings.manage")
  const parsed = facilitySchema.safeParse({
    id: formData.get("id"),
    slug: formData.get("slug"),
    name: formData.get("name"),
    nameEn: formData.get("nameEn"),
    description: formData.get("description"),
    descriptionEn: formData.get("descriptionEn"),
    usageConditions: formData.get("usageConditions"),
    usageConditionsEn: formData.get("usageConditionsEn"),
    capacity: formData.get("capacity"),
    status: formData.get("status"),
    isPublic: formData.get("isPublic") ? "on" : "off",
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Vérifiez les champs." }

  const facility = await prisma.facility.findFirst({
    where: { id: parsed.data.id, slug: parsed.data.slug, deletedAt: null },
    select: { id: true },
  })
  if (!facility) return { error: "Installation introuvable." }

  await prisma.$transaction([
    prisma.facility.update({
      where: { id: facility.id },
      data: {
        name: parsed.data.name,
        nameEn: parsed.data.nameEn,
        description: parsed.data.description,
        descriptionEn: parsed.data.descriptionEn,
        usageConditions: parsed.data.usageConditions,
        usageConditionsEn: parsed.data.usageConditionsEn,
        capacity: parsed.data.capacity,
        status: parsed.data.status,
        isPublic: parsed.data.isPublic === "on",
      },
    }),
    auditWrite(auth.id, "facility.update", "Facility", facility.id),
  ])
  refresh(parsed.data.slug)
  return { ok: true }
}

export async function addSchedule(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("settings.manage")
  const parsed = scheduleSchema.safeParse({
    facilityId: formData.get("facilityId"),
    slug: formData.get("slug"),
    dayOfWeek: formData.get("dayOfWeek"),
    opensAt: formData.get("opensAt"),
    closesAt: formData.get("closesAt"),
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Vérifiez l’horaire." }

  const facility = await prisma.facility.findFirst({
    where: { id: parsed.data.facilityId, slug: parsed.data.slug, deletedAt: null },
    select: { id: true },
  })
  if (!facility) return { error: "Installation introuvable." }

  const created = await prisma.facilitySchedule.create({
    data: {
      facilityId: facility.id,
      dayOfWeek: parsed.data.dayOfWeek,
      opensAt: clock(parsed.data.opensAt),
      closesAt: clock(parsed.data.closesAt),
    },
    select: { id: true },
  })
  await auditWrite(auth.id, "facility.schedule.create", "FacilitySchedule", created.id)
  refresh(parsed.data.slug)
  return { ok: true }
}

export async function removeSchedule(formData: FormData) {
  const auth = await requirePagePermission("settings.manage")
  const parsed = removeSchema.safeParse({
    facilityId: formData.get("facilityId"),
    slug: formData.get("slug"),
    id: formData.get("id"),
  })
  if (!parsed.success) return

  const schedule = await prisma.facilitySchedule.findFirst({
    where: { id: parsed.data.id, facilityId: parsed.data.facilityId },
    select: { id: true },
  })
  if (!schedule) return
  await prisma.facilitySchedule.delete({ where: { id: schedule.id } })
  await auditWrite(auth.id, "facility.schedule.delete", "FacilitySchedule", schedule.id)
  refresh(parsed.data.slug)
}

export async function addPrice(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("settings.manage")
  const parsed = priceSchema.safeParse({
    facilityId: formData.get("facilityId"),
    slug: formData.get("slug"),
    label: formData.get("label"),
    labelEn: formData.get("labelEn"),
    amount: formData.get("amount"),
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Vérifiez le tarif." }

  const facility = await prisma.facility.findFirst({
    where: { id: parsed.data.facilityId, slug: parsed.data.slug, deletedAt: null },
    select: { id: true },
  })
  if (!facility) return { error: "Installation introuvable." }

  const created = await prisma.priceRule.create({
    data: {
      facilityId: facility.id,
      label: parsed.data.label,
      labelEn: parsed.data.labelEn,
      amount: parsed.data.amount,
      currency: "XOF",
      active: true,
    },
    select: { id: true },
  })
  await auditWrite(auth.id, "facility.price.create", "PriceRule", created.id)
  refresh(parsed.data.slug)
  return { ok: true }
}

export async function removePrice(formData: FormData) {
  const auth = await requirePagePermission("settings.manage")
  const parsed = removeSchema.safeParse({
    facilityId: formData.get("facilityId"),
    slug: formData.get("slug"),
    id: formData.get("id"),
  })
  if (!parsed.success) return

  const price = await prisma.priceRule.findFirst({
    where: { id: parsed.data.id, facilityId: parsed.data.facilityId },
    select: { id: true },
  })
  if (!price) return
  await prisma.priceRule.delete({ where: { id: price.id } })
  await auditWrite(auth.id, "facility.price.delete", "PriceRule", price.id)
  refresh(parsed.data.slug)
}
