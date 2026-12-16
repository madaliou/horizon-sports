import "server-only"

import { connection } from "next/server"

import { logger } from "@/lib/logger"
import { prisma } from "@/lib/prisma"

import { ensureMenu } from "./seed"
import type { AdminMenuSection, MenuHouse, MenuLine, PublishedMenu } from "./types"

const sectionOrder = { sortOrder: "asc" as const }
const itemOrder = { sortOrder: "asc" as const }

function toMenuLine(item: { nameFr: string; nameEn: string; detailFr: string; detailEn: string; price: number; image: string }): MenuLine {
  return {
    name: item.nameFr,
    nameEn: item.nameEn,
    detail: item.detailFr,
    detailEn: item.detailEn,
    price: item.price,
    image: item.image,
  }
}

export async function getPublishedMenu(): Promise<PublishedMenu> {
  await connection()
  const sections = await loadSections()
  if (!sections) return { families: [], sides: null, houses: [] }
  const families = sections
    .filter((section) => section.block === "FAMILY")
    .map((section) => ({
      id: section.code,
      title: section.titleFr,
      titleEn: section.titleEn,
      text: section.textFr,
      textEn: section.textEn,
      cover: section.cover,
      items: section.items.map(toMenuLine),
    }))
  const sidesRow = sections.find((section) => section.block === "SIDES")
  const sides = sidesRow
    ? {
        id: sidesRow.code,
        title: sidesRow.titleFr,
        titleEn: sidesRow.titleEn,
        text: sidesRow.textFr,
        textEn: sidesRow.textEn,
        items: sidesRow.items.map(toMenuLine),
      }
    : null
  const houses: MenuHouse[] = []
  const seen = new Map<string, MenuHouse>()
  for (const section of sections.filter((row) => row.part === "BAR")) {
    const key = section.house ?? section.id
    let house = seen.get(key)
    if (!house) {
      house = {
        id: key,
        title: section.houseTitleFr || section.titleFr,
        titleEn: section.houseTitleEn || section.titleEn,
        text: section.houseTextFr,
        textEn: section.houseTextEn,
        wide: section.wide,
        groups: [],
      }
      seen.set(key, house)
      houses.push(house)
    }
    house.groups.push({
      id: section.code,
      title: section.titleFr,
      titleEn: section.titleEn,
      heading: section.heading,
      split: section.split,
      items: section.items.map(toMenuLine),
    })
  }
  return { families, sides, houses }
}

export async function getAdminMenu(part: "RESTAURANT" | "BAR"): Promise<AdminMenuSection[]> {
  await connection()
  const sections = await loadSections(part)
  if (!sections) return []
  return sections.map((section) => ({
    id: section.id,
    part: section.part,
    block: section.block,
    house: section.house,
    houseTitleFr: section.houseTitleFr,
    houseTitleEn: section.houseTitleEn,
    houseTextFr: section.houseTextFr,
    houseTextEn: section.houseTextEn,
    titleFr: section.titleFr,
    titleEn: section.titleEn,
    textFr: section.textFr,
    textEn: section.textEn,
    cover: section.cover,
    wide: section.wide,
    heading: section.heading,
    split: section.split,
    items: section.items.map((item) => ({
      id: item.id,
      nameFr: item.nameFr,
      nameEn: item.nameEn,
      detailFr: item.detailFr,
      detailEn: item.detailEn,
      price: item.price,
      image: item.image,
    })),
  }))
}

async function loadSections(part?: "RESTAURANT" | "BAR") {
  try {
    await ensureMenu()
    return await prisma.menuSection.findMany({
      where: part ? { part } : undefined,
      orderBy: part ? [{ block: "asc" }, sectionOrder] : [sectionOrder, { code: "asc" }],
      include: { items: { orderBy: itemOrder } },
    })
  } catch (error) {
    logger.exception("menu.load.failed", error)
    return null
  }
}

export async function quoteMenuItem(name: string): Promise<{ name: string; price: number; kind: "DISH" | "DRINK" } | null> {
  try {
    await ensureMenu()
    const item = await prisma.menuItem.findFirst({
      where: { nameFr: name },
      orderBy: { sortOrder: "asc" },
      select: { nameFr: true, price: true, section: { select: { block: true } } },
    })
    if (!item) return null
    return { name: item.nameFr, price: item.price, kind: item.section.block === "DRINKS" ? "DRINK" : "DISH" }
  } catch (error) {
    logger.exception("menu.quote.failed", error)
    return null
  }
}
