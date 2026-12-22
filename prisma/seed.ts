import { statSync } from "node:fs"
import { join } from "node:path"

import { hash } from "@node-rs/argon2"
import { PrismaClient } from "@prisma/client"

import {
  categoryCatalog,
  complexCatalog,
  defaultPitchPrice,
  facilityCatalog,
  gymPlanCatalog,
  pitchActivityCatalog,
  pitchPriceByCode,
  pitchSlot,
  poolOfferCatalog,
} from "./catalog"
import { PERMISSIONS, ROLE_PERMISSIONS, ROLES } from "../src/modules/auth/permissions"

const prisma = new PrismaClient()

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password || password.length < 8) {
    throw new Error("ADMIN_EMAIL et ADMIN_PASSWORD sont requis pour le seed.")
  }

  for (const permission of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: permission.code },
      update: { module: permission.module, description: permission.description },
      create: permission,
    })
  }

  for (const role of ROLES) {
    const saved = await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name, isSystem: true },
      create: { code: role.code, name: role.name, isSystem: true },
    })
    const grants = ROLE_PERMISSIONS[role.code]
    await prisma.rolePermission.deleteMany({ where: { roleId: saved.id } })
    const permissions = await prisma.permission.findMany({
      where: { code: { in: [...grants] } },
      select: { id: true },
    })
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({
        roleId: saved.id,
        permissionId: permission.id,
      })),
    })
  }

  const passwordHash = await hash(password, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  })
  const admin = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, status: "ACTIVE", deletedAt: null, failedLoginCount: 0, lockedUntil: null },
    create: { email, passwordHash, status: "ACTIVE" },
  })
  const superAdmin = await prisma.role.findUniqueOrThrow({ where: { code: "SUPER_ADMIN" } })
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: superAdmin.id } },
    update: {},
    create: { userId: admin.id, roleId: superAdmin.id },
  })

  await seedCatalog(prisma)
  await seedDefaultPitchPrices(prisma)
  await seedPitchActivities(prisma)
  await seedPoolOffers(prisma)
  await seedStandInPhotos(prisma)
  await seedDiningSpots(prisma)
}

const DINING_SPOTS = [
  { name: "Tamberma", nameEn: "Tamberma" },
  { name: "Tata Somba", nameEn: "Tata Somba" },
  { name: "Cascade de Kpimé", nameEn: "Kpime Waterfall" },
  { name: "Cascade de Womé", nameEn: "Wome Waterfall" },
  { name: "Mont Agou", nameEn: "Mount Agou" },
  { name: "Lac Togo", nameEn: "Lake Togo" },
  { name: "Aného", nameEn: "Aneho" },
  { name: "Fazao", nameEn: "Fazao" },
]

async function seedDiningSpots(db: PrismaClient) {
  const count = await db.diningSpot.count()
  if (count > 0) return
  await db.diningSpot.createMany({
    data: DINING_SPOTS.map((spot, sortOrder) => ({ ...spot, sortOrder, active: true })),
  })
}

// Tarif de départ des terrains (voir prisma/catalog.ts). Posé seulement si le terrain n'a encore aucun tarif,
// pour ne jamais écraser ce qui a été saisi en base ou dans l'administration.
async function seedDefaultPitchPrices(db: PrismaClient) {
  const pitches = await db.facility.findMany({
    where: { bookingMode: "EXCLUSIVE", deletedAt: null },
    select: { id: true, code: true, _count: { select: { priceRules: true } } },
  })
  for (const pitch of pitches) {
    if (pitch._count.priceRules > 0) continue
    await db.priceRule.create({
      data: {
        facilityId: pitch.id,
        label: pitchSlot.label,
        labelEn: pitchSlot.labelEn,
        amount: pitchPriceByCode[pitch.code] ?? defaultPitchPrice,
        currency: "XOF",
        durationMinutes: pitchSlot.durationMinutes,
        active: true,
      },
    })
  }
}

// Activités de départ des terrains. Créées si absentes, jamais réécrites. Le prix recopié est celui déjà publié.
async function seedPitchActivities(db: PrismaClient) {
  for (const [code, activities] of Object.entries(pitchActivityCatalog)) {
    const facility = await db.facility.findUnique({ where: { code }, select: { id: true } })
    if (!facility) continue
    const slot = await db.priceRule.findFirst({
      where: { facilityId: facility.id, active: true },
      orderBy: { amount: "asc" },
      select: { amount: true },
    })
    for (const [index, activity] of activities.entries()) {
      const existing = await db.facilityActivity.findFirst({
        where: { facilityId: facility.id, code: activity.code },
        select: { id: true },
      })
      if (existing) continue
      await db.facilityActivity.create({
        data: {
          facilityId: facility.id,
          code: activity.code,
          name: activity.name,
          nameEn: activity.nameEn,
          description: activity.description,
          descriptionEn: activity.descriptionEn,
          durationMinutes: activity.durationMinutes,
          price: slot?.amount ?? null,
          sortOrder: index,
          active: true,
        },
      })
    }
  }
}

// Offres de la piscine : une ligne PriceRule par code. Créées si absentes, jamais modifiées.
async function seedPoolOffers(db: PrismaClient) {
  const pool = await db.facility.findUnique({ where: { code: "POOL" }, select: { id: true } })
  if (!pool) return
  for (const offer of poolOfferCatalog) {
    const existing = await db.priceRule.findFirst({
      where: { facilityId: pool.id, code: offer.code },
      select: { id: true },
    })
    if (existing) continue
    await db.priceRule.create({
      data: {
        facilityId: pool.id,
        code: offer.code,
        label: offer.label,
        labelEn: offer.labelEn,
        amount: offer.amount,
        currency: "XOF",
        active: true,
      },
    })
  }
}

async function seedCatalog(db: PrismaClient) {
  const profile = await db.complexProfile.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: complexCatalog.name,
      slogan: complexCatalog.slogan,
      sloganEn: complexCatalog.sloganEn,
      description: complexCatalog.description,
      descriptionEn: complexCatalog.descriptionEn,
      currency: "XOF",
    },
  })
  if (!profile.sloganEn && profile.slogan === complexCatalog.slogan) {
    await db.complexProfile.update({ where: { id: "default" }, data: { sloganEn: complexCatalog.sloganEn } })
  }
  if (!profile.descriptionEn && profile.description === complexCatalog.description) {
    await db.complexProfile.update({
      where: { id: "default" },
      data: { descriptionEn: complexCatalog.descriptionEn },
    })
  }

  for (const category of categoryCatalog) {
    await db.facilityCategory.upsert({
      where: { code: category.code },
      update: { name: category.name, nameEn: category.nameEn, sortOrder: category.sortOrder },
      create: category,
    })
  }

  for (const facility of facilityCatalog) {
    const category = await db.facilityCategory.findUniqueOrThrow({ where: { code: facility.category } })
    await db.facility.upsert({
      where: { code: facility.code },
      update: {
        categoryId: category.id,
        slug: facility.slug,
        name: facility.name,
        nameEn: facility.nameEn,
        description: facility.description,
        descriptionEn: facility.descriptionEn,
        bookingMode: facility.bookingMode,
        isPublic: true,
      },
      create: {
        categoryId: category.id,
        code: facility.code,
        slug: facility.slug,
        name: facility.name,
        nameEn: facility.nameEn,
        description: facility.description,
        descriptionEn: facility.descriptionEn,
        bookingMode: facility.bookingMode,
        isPublic: true,
      },
    })
  }

  const gym = await db.facility.findUnique({ where: { code: "GYM" } })
  if (!gym) return
  for (const plan of gymPlanCatalog) {
    // Création seule : le prix et le texte d'une formule déjà en base ne sont jamais réécrits.
    const saved = await db.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: {},
      create: { ...plan, currency: "XOF", status: "ACTIVE" },
    })
    await db.subscriptionPlanFacility.upsert({
      where: { planId_facilityId: { planId: saved.id, facilityId: gym.id } },
      update: {},
      create: { planId: saved.id, facilityId: gym.id },
    })
  }
}

// Photos Unsplash, licence libre, en attendant les photos du complexe.
// Elles ne sont posées que si le lieu n’a encore aucune image.
const standInPhotos = [
  { code: "GYM", file: "gym.jpg", alt: "Haltères dans une salle de sport", altEn: "Dumbbells in a gym" },
  { code: "POOL", file: "piscine.jpg", alt: "Bassin extérieur au soleil", altEn: "Outdoor pool in the sun" },
  {
    code: "FOOTBALL_LARGE",
    file: "grand-terrain.jpg",
    alt: "Grand terrain de football et ses buts",
    altEn: "Large football pitch and its goals",
  },
  {
    code: "FOOTBALL_SMALL",
    file: "petit-terrain.jpg",
    alt: "Match de football sous les projecteurs",
    altEn: "Football match under floodlights",
  },
  {
    code: "TENNIS",
    file: "tennis.jpg",
    alt: "Joueur au service sur un court de tennis",
    altEn: "Player serving on a tennis court",
  },
  { code: "BASKETBALL", file: "basket.jpg", alt: "Ballon de basketball sous le panier", altEn: "Basketball under the hoop" },
  { code: "RESTAURANT", file: "bar.jpg", alt: "Salle d’un restaurant dressée", altEn: "Restaurant dining room, tables set" },
]

async function seedStandInPhotos(db: PrismaClient) {
  for (const photo of standInPhotos) {
    const facility = await db.facility.findUnique({
      where: { code: photo.code },
      select: { id: true, images: { select: { id: true } } },
    })
    if (!facility) continue
    if (facility.images.length > 0) {
      await db.facilityImage.updateMany({
        where: { facilityId: facility.id, alt: photo.alt, altEn: null },
        data: { altEn: photo.altEn },
      })
      continue
    }

    const key = `images/lieux/${photo.file}`
    const sizeBytes = statSync(join(process.cwd(), "public", key)).size
    const file = await db.storedFile.upsert({
      where: { key },
      update: { filename: photo.file, mimeType: "image/jpeg", sizeBytes },
      create: { key, filename: photo.file, mimeType: "image/jpeg", sizeBytes },
    })
    await db.facilityImage.create({
      data: { facilityId: facility.id, fileId: file.id, alt: photo.alt, altEn: photo.altEn, sortOrder: 50 },
    })
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error: unknown) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
