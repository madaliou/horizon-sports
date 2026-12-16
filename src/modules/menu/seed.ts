import "server-only"

import { bbBeers, bbSoft, houseDrinks, liquors, menuGroups, sideDishes, snbBeers, snbSoft, type CarteDish } from "@/content/carte"
import { en } from "@/i18n/dictionaries/en"
import { fr } from "@/i18n/dictionaries/fr"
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
  const ready = await prisma.setting.findUnique({ where: { key: SEEDED }, select: { key: true } })
  if (ready) return
  const families = menuGroups.map((group, sortOrder) => ({
    part: "RESTAURANT" as const,
    block: "FAMILY" as const,
    code: group.id,
    house: null,
    houseTitleFr: "",
    houseTitleEn: "",
    houseTextFr: "",
    houseTextEn: "",
    titleFr: fr.menu[group.id],
    titleEn: en.menu[group.id],
    textFr: fr.menu[`${group.id}Text`],
    textEn: en.menu[`${group.id}Text`],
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
    titleFr: fr.menu.side,
    titleEn: en.menu.side,
    textFr: fr.menu.sideText,
    textEn: en.menu.sideText,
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
    houseTitleFr: fr.menu[group.card],
    houseTitleEn: en.menu[group.card],
    houseTextFr: fr.menu[`${group.card}Text`],
    houseTextEn: en.menu[`${group.card}Text`],
    titleFr: fr.menu[group.title],
    titleEn: en.menu[group.title],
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
    await prisma.$transaction(async (tx) => {
      const again = await tx.setting.findUnique({ where: { key: SEEDED }, select: { key: true } })
      if (again) return
      for (const section of [...families, sides, ...bars]) {
        const { items, ...data } = section
        await tx.menuSection.create({ data: { ...data, items: { create: items } } })
      }
      await tx.setting.create({
        data: {
          key: SEEDED,
          value: true,
          description: "La carte du menu a été copiée une fois depuis le catalogue d’origine.",
        },
      })
    })
  } catch (error) {
    const seeded = await prisma.setting.findUnique({ where: { key: SEEDED }, select: { key: true } })
    if (seeded) return
    throw error
  }
}
