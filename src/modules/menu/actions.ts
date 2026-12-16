"use server"

import { randomBytes } from "node:crypto"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { auditWrite } from "@/lib/audit"
import { requirePagePermission } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"
import type { FormState } from "@/modules/facilities/actions"

import { toEnglish } from "./translate"

const AMOUNT_ERROR = "Le montant est un nombre entier de francs, sans virgule."
const IMAGE = /^\/images\/carte\/[a-zA-Z0-9._-]+$/
const PHOTO_DIR = path.join(process.cwd(), "public/images/carte")

const amount = z
  .string()
  .transform((value) => value.replace(/[\s\u00a0\u202f]/g, ""))
  .pipe(z.string().regex(/^\d{1,7}$/, AMOUNT_ERROR))
  .transform(Number)
  .refine((value) => value <= 1_000_000, AMOUNT_ERROR)

const words = (max: number) => z.string().trim().max(max, `Texte trop long (${max} caractères).`)

function refresh() {
  revalidatePath("/menu")
  revalidatePath("/fr/menu")
  revalidatePath("/en/menu")
  revalidatePath("/admin/carte")
}

async function saveImage(file: FormDataEntryValue | null, current: FormDataEntryValue | null, required: boolean): Promise<string | { error: string }> {
  if (file instanceof File && file.size > 0) {
    if (file.size > 4 * 1024 * 1024) return { error: "La photo dépasse 4 Mo." }
    const bytes = Buffer.from(await file.arrayBuffer())
    const extension = imageExtension(bytes)
    if (!extension) return { error: "La photo doit être un JPEG, un PNG ou un WebP." }
    const filename = `menu-${randomBytes(8).toString("hex")}.${extension}`
    await mkdir(PHOTO_DIR, { recursive: true })
    await writeFile(path.join(PHOTO_DIR, filename), bytes)
    return `/images/carte/${filename}`
  }
  if (typeof current === "string" && IMAGE.test(current)) return current
  if (required) return { error: "Ajoutez une photo." }
  return ""
}

function imageExtension(bytes: Buffer) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg"
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png"
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp"
  return null
}

export async function saveMenuItem(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("product.manage")
  const parsed = z
    .object({
      id: z.string().trim().optional(),
      sectionId: z.string().trim().min(1),
      name: words(180).min(1, "Le nom est obligatoire."),
      detail: words(255),
      price: amount,
    })
    .safeParse({
      id: String(formData.get("id") ?? ""),
      sectionId: formData.get("sectionId"),
      name: formData.get("name") ?? "",
      detail: formData.get("detail") ?? "",
      price: String(formData.get("price") ?? ""),
    })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Article incomplet." }
  const section = await prisma.menuSection.findUnique({ where: { id: parsed.data.sectionId }, select: { id: true, block: true } })
  if (!section) return { error: "Cette partie du menu n’existe plus." }
  const needsPhoto = section.block === "SIDES"
  const image = await saveImage(formData.get("image"), formData.get("currentImage"), needsPhoto)
  if (typeof image !== "string") return image
  const nameFr = parsed.data.name
  const clash = await prisma.menuItem.findFirst({
    where: { nameFr, ...(parsed.data.id ? { NOT: { id: parsed.data.id } } : {}) },
    select: { id: true },
  })
  if (clash) return { error: "Ce nom est déjà au menu. La commande reconnaît un article par ce nom." }
  const existing = parsed.data.id
    ? await prisma.menuItem.findUnique({
        where: { id: parsed.data.id },
        select: { id: true, nameFr: true, nameEn: true, detailFr: true, detailEn: true },
      })
    : null
  if (parsed.data.id && !existing) return { error: "Cet article n’est plus au menu." }
  const [nameEn, detailEn] = await Promise.all([
    toEnglish(nameFr, existing ? { source: existing.nameFr, english: existing.nameEn } : undefined, 180),
    toEnglish(parsed.data.detail, existing ? { source: existing.detailFr, english: existing.detailEn } : undefined, 255),
  ])
  const data = {
    sectionId: section.id,
    nameFr,
    nameEn,
    detailFr: parsed.data.detail,
    detailEn,
    price: parsed.data.price,
    image,
  }
  if (existing) {
    await prisma.menuItem.update({ where: { id: existing.id }, data })
    await auditWrite(auth.id, "menu.item.update", "MenuItem", existing.id)
  } else {
    const last = await prisma.menuItem.aggregate({ where: { sectionId: section.id }, _max: { sortOrder: true } })
    const created = await prisma.menuItem.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 } })
    await auditWrite(auth.id, "menu.item.create", "MenuItem", created.id)
  }
  refresh()
  return { ok: true }
}

export async function deleteMenuItem(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("product.manage")
  const id = String(formData.get("id") ?? "")
  if (!id) return { error: "Article introuvable." }
  const existing = await prisma.menuItem.findUnique({ where: { id }, select: { id: true } })
  if (!existing) return { error: "Cet article n’est plus au menu." }
  await prisma.menuItem.delete({ where: { id } })
  await auditWrite(auth.id, "menu.item.delete", "MenuItem", id)
  refresh()
  return { ok: true }
}

export async function moveMenuItem(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("product.manage")
  const id = String(formData.get("id") ?? "")
  const direction = formData.get("direction") === "up" ? -1 : 1
  const item = await prisma.menuItem.findUnique({ where: { id }, select: { id: true, sectionId: true, sortOrder: true } })
  if (!item) return { error: "Cet article n’est plus au menu." }
  const siblings = await prisma.menuItem.findMany({
    where: { sectionId: item.sectionId },
    orderBy: { sortOrder: "asc" },
    select: { id: true, sortOrder: true },
  })
  const index = siblings.findIndex((row) => row.id === item.id)
  const neighbor = siblings[index + direction]
  if (!neighbor) return { ok: true }
  await prisma.$transaction([
    prisma.menuItem.update({ where: { id: item.id }, data: { sortOrder: neighbor.sortOrder } }),
    prisma.menuItem.update({ where: { id: neighbor.id }, data: { sortOrder: item.sortOrder } }),
  ])
  await auditWrite(auth.id, "menu.item.move", "MenuItem", item.id)
  refresh()
  return { ok: true }
}

const sectionSchema = z.object({
  id: z.string().trim().optional(),
  part: z.enum(["RESTAURANT", "BAR"]),
  block: z.enum(["FAMILY", "SIDES", "DRINKS"]),
  title: words(120).min(1, "Le titre est obligatoire."),
  text: words(255),
  house: z.string().trim().max(40).optional(),
  houseTitle: words(120),
  houseText: words(255),
  heading: z.boolean(),
  split: z.boolean(),
  wide: z.boolean(),
})

export async function saveMenuSection(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("product.manage")
  const parsed = sectionSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    part: formData.get("part"),
    block: formData.get("block"),
    title: formData.get("title") ?? "",
    text: formData.get("text") ?? "",
    house: String(formData.get("house") ?? ""),
    houseTitle: formData.get("houseTitle") ?? "",
    houseText: formData.get("houseText") ?? "",
    heading: formData.get("heading") === "on",
    split: formData.get("split") === "on",
    wide: formData.get("wide") === "on",
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Rubrique incomplète." }
  const input = parsed.data
  if (input.part === "RESTAURANT" && input.block === "DRINKS") return { error: "Une boisson se range dans le bar." }
  if (input.part === "BAR" && input.block !== "DRINKS") return { error: "Le bar ne contient que des boissons." }
  const cover = await saveImage(formData.get("cover"), formData.get("currentCover"), input.block === "FAMILY" && !input.id)
  if (typeof cover !== "string") return cover
  if (input.block === "FAMILY" && !cover) return { error: "Ajoutez la photo de la famille." }

  if (input.id) {
    const existing = await prisma.menuSection.findUnique({ where: { id: input.id } })
    if (!existing) return { error: "Cette rubrique n’est plus au menu." }
    const [titleEn, textEn] = await Promise.all([
      toEnglish(input.title, { source: existing.titleFr, english: existing.titleEn }, 120),
      toEnglish(input.text, { source: existing.textFr, english: existing.textEn }, 255),
    ])
    await prisma.menuSection.update({
      where: { id: existing.id },
      data: {
        titleFr: input.title,
        titleEn,
        textFr: input.text,
        textEn,
        cover: input.block === "FAMILY" ? cover : existing.cover,
        heading: existing.block === "DRINKS" ? input.heading : existing.heading,
        split: existing.block === "DRINKS" ? input.split : existing.split,
      },
    })
    if (existing.house) {
      const houseTitle = input.houseTitle || input.title
      const [houseTitleEn, houseTextEn] = await Promise.all([
        toEnglish(houseTitle, { source: existing.houseTitleFr, english: existing.houseTitleEn }, 120),
        toEnglish(input.houseText, { source: existing.houseTextFr, english: existing.houseTextEn }, 255),
      ])
      await prisma.menuSection.updateMany({
        where: { house: existing.house },
        data: {
          houseTitleFr: houseTitle,
          houseTitleEn,
          houseTextFr: input.houseText,
          houseTextEn,
          wide: input.wide,
        },
      })
    }
    await auditWrite(auth.id, "menu.section.update", "MenuSection", existing.id)
    refresh()
    return { ok: true }
  }

  if (input.block === "SIDES") {
    const taken = await prisma.menuSection.findFirst({ where: { block: "SIDES" }, select: { id: true } })
    if (taken) return { error: "Les accompagnements sont déjà au menu." }
  }
  let house: string | null = null
  let houseTitleFr = ""
  let houseTitleEn = ""
  let houseTextFr = ""
  let houseTextEn = ""
  let wide = false
  if (input.part === "BAR") {
    const chosen = input.house && input.house !== "new" ? input.house : ""
    if (chosen) {
      const sibling = await prisma.menuSection.findFirst({ where: { house: chosen } })
      if (!sibling) return { error: "Cette maison n’est plus au bar." }
      house = sibling.house
      houseTitleFr = sibling.houseTitleFr
      houseTitleEn = sibling.houseTitleEn
      houseTextFr = sibling.houseTextFr
      houseTextEn = sibling.houseTextEn
      wide = sibling.wide
    } else {
      if (!input.houseTitle) return { error: "Le nom de la maison est obligatoire." }
      house = `h-${randomBytes(3).toString("hex")}`
      houseTitleFr = input.houseTitle
      houseTextFr = input.houseText
      ;[houseTitleEn, houseTextEn] = await Promise.all([
        toEnglish(input.houseTitle, undefined, 120),
        toEnglish(input.houseText, undefined, 255),
      ])
      wide = input.wide
    }
  }
  const [titleEn, textEn] = await Promise.all([
    toEnglish(input.title, undefined, 120),
    toEnglish(input.text, undefined, 255),
  ])
  const last = await prisma.menuSection.aggregate({
    where: { part: input.part, block: input.block },
    _max: { sortOrder: true },
  })
  const created = await prisma.menuSection.create({
    data: {
      part: input.part,
      block: input.block,
      code: `s-${randomBytes(4).toString("hex")}`,
      house,
      houseTitleFr,
      houseTitleEn,
      houseTextFr,
      houseTextEn,
      titleFr: input.title,
      titleEn,
      textFr: input.text,
      textEn,
      cover,
      wide,
      heading: input.block === "DRINKS" ? input.heading : true,
      split: input.split,
      sortOrder: (last._max.sortOrder ?? -1) + 1,
    },
  })
  await auditWrite(auth.id, "menu.section.create", "MenuSection", created.id)
  refresh()
  return { ok: true }
}

export async function deleteMenuSection(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("product.manage")
  const id = String(formData.get("id") ?? "")
  const existing = await prisma.menuSection.findUnique({ where: { id }, select: { id: true } })
  if (!existing) return { error: "Cette rubrique n’est plus au menu." }
  await prisma.menuSection.delete({ where: { id } })
  await auditWrite(auth.id, "menu.section.delete", "MenuSection", id)
  refresh()
  return { ok: true }
}

export async function moveMenuSection(_state: FormState, formData: FormData): Promise<FormState> {
  const auth = await requirePagePermission("product.manage")
  const id = String(formData.get("id") ?? "")
  const direction = formData.get("direction") === "up" ? -1 : 1
  const section = await prisma.menuSection.findUnique({
    where: { id },
    select: { id: true, part: true, block: true, sortOrder: true },
  })
  if (!section) return { error: "Cette rubrique n’est plus au menu." }
  const siblings = await prisma.menuSection.findMany({
    where: { part: section.part, block: section.block },
    orderBy: { sortOrder: "asc" },
    select: { id: true, sortOrder: true },
  })
  const index = siblings.findIndex((row) => row.id === section.id)
  const neighbor = siblings[index + direction]
  if (!neighbor) return { ok: true }
  await prisma.$transaction([
    prisma.menuSection.update({ where: { id: section.id }, data: { sortOrder: neighbor.sortOrder } }),
    prisma.menuSection.update({ where: { id: neighbor.id }, data: { sortOrder: section.sortOrder } }),
  ])
  await auditWrite(auth.id, "menu.section.move", "MenuSection", section.id)
  refresh()
  return { ok: true }
}
