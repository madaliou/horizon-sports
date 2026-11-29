import { connection } from "next/server"

import { localePath, pick, type Locale } from "@/i18n/config"
import { dictionaryFor } from "@/i18n/dictionaries"
import { formatXof } from "@/lib/money"
import { prisma } from "@/lib/prisma"

const ORDER = [
  "GYM",
  "POOL",
  "FOOTBALL_LARGE",
  "FOOTBALL_SMALL",
  "TENNIS",
  "BASKETBALL",
  "RESTAURANT",
]

const INTL_LOCALE: Record<Locale, string> = { fr: "fr-FR", en: "en-GB" }

const facilityInclude = {
  category: { select: { name: true, nameEn: true } },
  images: {
    orderBy: { sortOrder: "asc" as const },
    select: { alt: true, altEn: true, file: { select: { key: true } } },
  },
  schedules: { orderBy: [{ dayOfWeek: "asc" as const }, { opensAt: "asc" as const }] },
  priceRules: { where: { active: true }, orderBy: { amount: "asc" as const } },
  equipment: { select: { quantity: true, equipment: { select: { name: true } } } },
  closures: { orderBy: { startsAt: "asc" as const } },
}

export async function listPublicFacilities(lang: Locale = "fr") {
  await connection()
  const now = new Date()
  const rows = await prisma.facility.findMany({
    where: { isPublic: true, deletedAt: null, status: { not: "CLOSED" } },
    include: facilityInclude,
  })
  return rows
    .map((row) => presentFacility(row, now, lang))
    .sort((a, b) => ORDER.indexOf(a.code) - ORDER.indexOf(b.code))
}

export async function getPublicFacility(slug: string, lang: Locale = "fr") {
  await connection()
  const now = new Date()
  const row = await prisma.facility.findFirst({
    where: { slug, isPublic: true, deletedAt: null, status: { not: "CLOSED" } },
    include: {
      ...facilityInclude,
      classes: {
        where: { status: "SCHEDULED" },
        orderBy: { startsAt: "asc" },
        select: {
          id: true,
          title: true,
          titleEn: true,
          startsAt: true,
          endsAt: true,
          price: true,
          capacity: true,
        },
      },
      planLinks: {
        where: { plan: { status: "ACTIVE" } },
        select: {
          plan: {
            select: {
              id: true,
              name: true,
              nameEn: true,
              description: true,
              descriptionEn: true,
              price: true,
              durationDays: true,
            },
          },
        },
      },
    },
  })
  if (!row) return null
  return {
    ...presentFacility(row, now, lang),
    classes: row.classes
      .filter((item) => item.startsAt >= now)
      .slice(0, 6)
      .map((item) => ({
        id: item.id,
        title: pick(lang, item.title, item.titleEn),
        when: formatRange(item.startsAt, item.endsAt, lang),
        price: item.price === null ? null : formatXof(item.price),
        capacity: item.capacity,
      })),
    plans: row.planLinks.map((link) => ({
      id: link.plan.id,
      name: pick(lang, link.plan.name, link.plan.nameEn),
      description: pick(lang, link.plan.description, link.plan.descriptionEn),
      price: formatXof(link.plan.price),
      durationDays: link.plan.durationDays,
    })),
  }
}

export async function listPublishedPromotions(lang: Locale = "fr") {
  await connection()
  const now = new Date()
  const rows = await prisma.promotion.findMany({
    where: {
      published: true,
      status: "ACTIVE",
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
    },
    orderBy: { title: "asc" },
    select: { id: true, title: true, titleEn: true, description: true, descriptionEn: true },
  })
  return rows.map((row) => ({
    id: row.id,
    title: pick(lang, row.title, row.titleEn),
    description: pick(lang, row.description, row.descriptionEn),
  }))
}

export async function getComplexProfile(lang: Locale = "fr") {
  await connection()
  const row = await prisma.complexProfile.findUnique({
    where: { id: "default" },
    select: {
      name: true,
      slogan: true,
      sloganEn: true,
      description: true,
      descriptionEn: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      country: true,
    },
  })
  if (!row) return null
  return {
    name: row.name,
    slogan: pick(lang, row.slogan, row.sloganEn),
    description: pick(lang, row.description, row.descriptionEn),
    email: row.email,
    phone: row.phone,
    address: row.address,
    city: row.city,
    country: row.country,
  }
}

function presentFacility(row: {
  id: string
  code: string
  slug: string
  name: string
  nameEn: string | null
  description: string | null
  descriptionEn: string | null
  capacity: number | null
  bookingMode: "EXCLUSIVE" | "NONE"
  status: "ACTIVE" | "MAINTENANCE" | "CLOSED"
  usageConditions: string | null
  usageConditionsEn: string | null
  category: { name: string; nameEn: string | null }
  images: { alt: string; altEn: string | null; file: { key: string } }[]
  schedules: { dayOfWeek: number; opensAt: Date; closesAt: Date }[]
  priceRules: {
    id: string
    label: string
    labelEn: string | null
    amount: number
    validFrom: Date | null
    validTo: Date | null
  }[]
  equipment: { quantity: number; equipment: { name: string } }[]
  closures: { id: string; startsAt: Date; endsAt: Date; reason: string; reasonEn: string | null }[]
}, now: Date, lang: Locale) {
  const t = dictionaryFor(lang)
  return {
    id: row.id,
    code: row.code,
    slug: row.slug,
    name: pick(lang, row.name, row.nameEn),
    description: pick(lang, row.description, row.descriptionEn),
    capacity: row.capacity,
    bookingMode: row.bookingMode,
    status: row.status,
    usageConditions: pick(lang, row.usageConditions, row.usageConditionsEn),
    categoryName: pick(lang, row.category.name, row.category.nameEn),
    images: row.images.map((image) => ({
      alt: pick(lang, image.alt, image.altEn),
      src: image.file.key.startsWith("http") ? image.file.key : `/${image.file.key.replace(/^\//, "")}`,
    })),
    schedules: row.schedules.map((slot) => ({
      day: t.common.days[slot.dayOfWeek - 1] ?? t.common.day,
      hours: `${formatClock(slot.opensAt, lang)} – ${formatClock(slot.closesAt, lang)}`,
    })),
    prices: row.priceRules
      .filter((rule) => (!rule.validFrom || rule.validFrom <= now) && (!rule.validTo || rule.validTo >= now))
      .map((rule) => ({ id: rule.id, label: pick(lang, rule.label, rule.labelEn), amount: formatXof(rule.amount) })),
    equipment: row.equipment.map((item) => ({
      name: item.equipment.name,
      quantity: item.quantity,
    })),
    closures: row.closures
      .filter((closure) => closure.endsAt >= now)
      .map((closure) => ({
        id: closure.id,
        reason: pick(lang, closure.reason, closure.reasonEn),
        when: formatRange(closure.startsAt, closure.endsAt, lang),
      })),
  }
}

export function facilityAction(
  facility: { code: string; slug: string; bookingMode: "EXCLUSIVE" | "NONE" },
  lang: Locale = "fr",
) {
  const actions = dictionaryFor(lang).facilities.actions
  const page = localePath(lang, `/installations/${facility.slug}`)
  if (facility.bookingMode === "EXCLUSIVE") {
    return { href: `${localePath(lang, "/connexion")}?next=${page}`, label: actions.book }
  }
  if (facility.code === "GYM") return { href: `${page}#formules`, label: actions.plans }
  if (facility.code === "POOL") return { href: `${page}#acces`, label: actions.access }
  return { href: page, label: actions.discover }
}

function formatClock(value: Date, lang: Locale) {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(value)
}

function formatRange(start: Date, end: Date, lang: Locale) {
  const date = new Intl.DateTimeFormat(INTL_LOCALE[lang], { dateStyle: "medium", timeStyle: "short" })
  return `${date.format(start)} – ${date.format(end)}`
}
