"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { auditWrite } from "@/lib/audit"
import { requirePagePermission } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"

const blank = (max: number) => z.string().trim().max(max).transform((value) => (value === "" ? null : value))

const profileSchema = z.object({
  name: z.string().trim().min(1, "Le nom est requis.").max(160),
  legalName: blank(200),
  slogan: blank(200),
  sloganEn: blank(200),
  description: blank(4000),
  descriptionEn: blank(4000),
  email: z
    .string()
    .trim()
    .max(255)
    .transform((value) => (value === "" ? null : value))
    .refine((value) => value === null || z.email().safeParse(value).success, "Adresse e-mail invalide."),
  phone: blank(32),
  address: blank(255),
  city: blank(120),
  country: blank(80),
  timezone: blank(64),
})

export type ProfileState = { error: string } | { ok: true } | null

export async function updateComplexProfile(_state: ProfileState, formData: FormData): Promise<ProfileState> {
  const auth = await requirePagePermission("settings.manage")
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    legalName: formData.get("legalName"),
    slogan: formData.get("slogan"),
    sloganEn: formData.get("sloganEn"),
    description: formData.get("description"),
    descriptionEn: formData.get("descriptionEn"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    address: formData.get("address"),
    city: formData.get("city"),
    country: formData.get("country"),
    timezone: formData.get("timezone"),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Vérifiez les champs." }
  }

  await prisma.$transaction([
    prisma.complexProfile.update({ where: { id: "default" }, data: parsed.data }),
    auditWrite(auth.id, "complex.update", "ComplexProfile", "default"),
  ])

  revalidatePath("/[lang]", "layout")
  revalidatePath("/admin")
  revalidatePath("/admin/complexe")
  return { ok: true }
}
