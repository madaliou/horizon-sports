import "server-only"

import { bbBeers, bbSoft, houseDrinks, liquors, menuGroups, sideDishes, snbBeers, snbSoft, type CarteDish } from "@/content/carte"
import { en } from "@/i18n/dictionaries/en"
import { fr } from "@/i18n/dictionaries/fr"
import { logger } from "@/lib/logger"
import { prisma } from "@/lib/prisma"

const SEEDED = "menu.seeded"

type DraftItem = {
  nameFr: string
  nameEn: string
  detailFr: string
  detailEn: string
  price: number
  image: string
  sortOrder: number
}

function toDraftItems(items: CarteDish[]): DraftItem[] {
  return items.map((item, sortOrder) => ({
    nameFr: item.name,
    nameEn: item.nameEn,
    detailFr: item.detail,
    detailEn: item.detailEn,
    price: item.price,
    image: item.image,
    sortOrder,
  }))
}

export async function ensureMenu() {
  try {
    const ready = await prisma.setting.findUnique({ where: { key: SEEDED }, select: { key: true } })
    if (ready) return
  } catch (error) {
    logger.exception("menu.seed.failed", error)
    return
  }
  const families = menuGroups.map((group, sortOrder) => ({
    part: "RESTAURANT" as const,
    block: "FAMILY" as const,
    code: group.id,
    house: null,
    houseTitleFr: "",
    houseTitleEn: "",
    houseTextFr: "",
    houseTextEn: "",
    titleFr: copy(group.id),
    titleEn: copyEn(group.id),
    textFr: copy(`${group.id}Text`),
    textEn: copyEn(`${group.id}Text`),
    cover: group.cover,
    wide: false,
    heading: true,
    split: false,
    sortOrder,
    items: toDraftItems(group.items),
  }))
  const sides = {
    part: "RESTAURANT" as const,
    block: "SIDES" as const,
    code: "side",
    house: null,
    houseTitleFr: "",
    houseTitleEn: "",
    houseTextFr: "",
    houseTextEn: "",
    titleFr: copy("side"),
    titleEn: copyEn("side"),
    textFr: copy("sideText"),
    textEn: copyEn("sideText"),
    cover: "",
    wide: false,
    heading: true,
    split: false,
    sortOrder: 0,
    items: toDraftItems(sideDishes),
  }
  const bars = [
    { code: "bb-beers", house: "bb", title: "bbBeers" as const, card: "bb" as const, items: bbBeers, wide: true, heading: true, split: false, sortOrder: 0 },
    { code: "bb-soft", house: "bb", title: "bbSoft" as const, card: "bb" as const, items: bbSoft, wide: true, heading: true, split: true, sortOrder: 1 },
    { code: "snb-beers", house: "snb", title: "snbBeers" as const, card: "snb" as const, items: snbBeers, wide: false, heading: true, split: false, sortOrder: 2 },
    { code: "snb-soft", house: "snb", title: "snbSoft" as const, card: "snb" as const, items: snbSoft, wide: false, heading: true, split: false, sortOrder: 3 },
    { code: "house", house: "house", title: "house" as const, card: "house" as const, items: houseDrinks, wide: false, heading: false, split: false, sortOrder: 4 },
    { code: "liquors", house: "liquors", title: "liquors" as const, card: "liquors" as const, items: liquors, wide: false, heading: false, split: true, sortOrder: 5 },
  ].map((group) => ({
    part: "BAR" as const,
    block: "DRINKS" as const,
    code: group.code,
    house: group.house,
    houseTitleFr: copy(group.card),
    houseTitleEn: copyEn(group.card),
    houseTextFr: copy(`${group.card}Text`),
    houseTextEn: copyEn(`${group.card}Text`),
    titleFr: copy(group.title),
    titleEn: copyEn(group.title),
    textFr: "",
    textEn: "",
    cover: "",
    wide: group.wide,
    heading: group.heading,
    split: group.split,
    sortOrder: group.sortOrder,
    items: toDraftItems(group.items),
  }))

  try {
    for (const section of [...families, sides, ...bars]) {
      const { items, ...data } = section
      await prisma.menuSection.upsert({
        where: { code: data.code },
        create: { ...data, items: { create: items } },
        update: {},
      })
    }
    await prisma.setting.upsert({
      where: { key: SEEDED },
      create: {
        key: SEEDED,
        value: true,
        description: "La carte du menu a été copiée une fois depuis le catalogue d’origine.",
      },
      update: {},
    })
  } catch (error) {
    logger.exception("menu.seed.failed", error)
  }
}

function copy(key: string) {
  const value = (fr.menu as Record<string, unknown>)[key]
  return typeof value === "string" ? value : ""
}

function copyEn(key: string) {
  const value = (en.menu as Record<string, unknown>)[key]
  return typeof value === "string" ? value : ""
}
