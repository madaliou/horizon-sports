"use server"

import { randomBytes } from "node:crypto"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { auditWrite } from "@/lib/audit"
import { requirePagePermission } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"
import type { FormState } from "@/modules/facilities/actions"

const nameSchema = z.string().trim().min(1, "Le nom est requis.").max(80, "Le nom est trop long.")

function refresh() {
  revalidatePath("/admin/tables")
  revalidatePath("/admin/tables/qr")
  revalidatePath("/admin/caisse")
  revalidatePath("/admin/journal")
  revalidatePath("/[lang]/menu", "page")
}

export async function createSpot(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("order.manage")
  const name = nameSchema.safeParse(formData.get("name"))
  const nameEn = z.string().trim().max(80).safeParse(String(formData.get("nameEn") ?? ""))
  if (!name.success) return { error: name.error.issues[0]?.message ?? "Vérifiez le nom." }
  if (!nameEn.success) return { error: "Le nom anglais est trop long." }

  const taken = await prisma.diningSpot.findUnique({ where: { name: name.data }, select: { id: true } })
  if (taken) return { error: "Cette table existe déjà." }

  const last = await prisma.diningSpot.aggregate({ _max: { sortOrder: true } })
  const created = await prisma.diningSpot.create({
    data: {
      name: name.data,
      nameEn: nameEn.data,
      sortOrder: (last._max.sortOrder ?? -1) + 1,
    },
    select: { id: true },
  })
  await auditWrite(auth.id, "spot.create", "DiningSpot", created.id, { label: name.data })
  refresh()
  return { ok: true }
}

export async function updateSpot(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("order.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  const name = nameSchema.safeParse(formData.get("name"))
  const nameEn = z.string().trim().max(80).safeParse(String(formData.get("nameEn") ?? ""))
  if (!id.success) return { error: "Table introuvable." }
  if (!name.success) return { error: name.error.issues[0]?.message ?? "Vérifiez le nom." }
  if (!nameEn.success) return { error: "Le nom anglais est trop long." }

  const existing = await prisma.diningSpot.findUnique({ where: { id: id.data }, select: { id: true, name: true } })
  if (!existing) return { error: "Cette table n’existe plus." }

  const taken = await prisma.diningSpot.findFirst({
    where: { name: name.data, id: { not: existing.id } },
    select: { id: true },
  })
  if (taken) return { error: "Cette table existe déjà." }

  await prisma.diningSpot.update({
    where: { id: existing.id },
    data: {
      name: name.data,
      nameEn: nameEn.data,
      active: formData.get("active") === "on",
    },
  })
  await auditWrite(auth.id, "spot.update", "DiningSpot", existing.id, { label: name.data })
  refresh()
  return { ok: true }
}

export async function deleteSpot(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("order.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  if (!id.success) return { error: "Table introuvable." }
  const existing = await prisma.diningSpot.findUnique({ where: { id: id.data }, select: { id: true, name: true } })
  if (!existing) return { error: "Cette table n’existe plus." }
  await prisma.diningSpot.delete({ where: { id: existing.id } })
  await auditWrite(auth.id, "spot.delete", "DiningSpot", existing.id, { label: existing.name })
  refresh()
  return { ok: true }
}

export async function renewSpotToken(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("order.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  if (!id.success) return { error: "Table introuvable." }
  const existing = await prisma.diningSpot.findUnique({ where: { id: id.data }, select: { id: true, name: true } })
  if (!existing) return { error: "Cette table n’existe plus." }
  await prisma.diningSpot.update({ where: { id: existing.id }, data: { token: randomBytes(12).toString("hex") } })
  await auditWrite(auth.id, "spot.token", "DiningSpot", existing.id, { label: existing.name })
  refresh()
  return { ok: true }
}

export async function moveSpot(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("order.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  const direction = formData.get("direction") === "up" ? -1 : 1
  if (!id.success) return { error: "Table introuvable." }
  const spots = await prisma.diningSpot.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, sortOrder: true, name: true },
  })
  const index = spots.findIndex((spot) => spot.id === id.data)
  const neighbor = spots[index + direction]
  if (index < 0 || !neighbor) return { ok: true }
  const current = spots[index]
  await prisma.$transaction([
    prisma.diningSpot.update({ where: { id: current.id }, data: { sortOrder: neighbor.sortOrder } }),
    prisma.diningSpot.update({ where: { id: neighbor.id }, data: { sortOrder: current.sortOrder } }),
  ])
  await auditWrite(auth.id, "spot.move", "DiningSpot", current.id, { label: current.name })
  refresh()
  return { ok: true }
}
