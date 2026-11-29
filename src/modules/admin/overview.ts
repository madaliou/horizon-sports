import { prisma } from "@/lib/prisma"

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`

export async function getAdminOverview() {
  const [facilities, customers, users, profile, withoutPrice, withoutHours, untranslated, pricesUntranslated] =
    await Promise.all([
      prisma.facility.count({ where: { deletedAt: null } }),
      prisma.customer.count({ where: { deletedAt: null } }),
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.complexProfile.findUnique({
        where: { id: "default" },
        select: {
          address: true,
          phone: true,
          email: true,
          timezone: true,
          slogan: true,
          sloganEn: true,
          description: true,
          descriptionEn: true,
        },
      }),
      prisma.facility.count({
        where: { deletedAt: null, isPublic: true, priceRules: { none: { active: true } } },
      }),
      prisma.facility.count({
        where: { deletedAt: null, isPublic: true, schedules: { none: {} } },
      }),
      prisma.facility.findMany({
        where: { deletedAt: null, isPublic: true },
        select: {
          nameEn: true,
          description: true,
          descriptionEn: true,
          usageConditions: true,
          usageConditionsEn: true,
        },
      }),
      prisma.priceRule.count({
        where: { active: true, facility: { deletedAt: null, isPublic: true }, OR: [{ labelEn: null }, { labelEn: "" }] },
      }),
    ])

  const gaps: { href: string; label: string }[] = []
  if (!profile?.address) gaps.push({ href: "/admin/complexe", label: "L’adresse du complexe n’est pas publiée." })
  if (!profile?.phone && !profile?.email) {
    gaps.push({ href: "/admin/complexe", label: "Le téléphone et l’email du complexe ne sont pas publiés." })
  }
  if (!profile?.timezone) {
    gaps.push({ href: "/admin/complexe", label: "Le fuseau horaire n’est pas choisi. Il sera requis pour les réservations." })
  }
  if (withoutHours > 0) {
    gaps.push({ href: "/admin/installations", label: `${plural(withoutHours, "installation")} sans horaires publiés.` })
  }
  if (withoutPrice > 0) {
    gaps.push({ href: "/admin/installations", label: `${plural(withoutPrice, "installation")} sans tarif publié.` })
  }

  const english: { href: string; label: string }[] = []
  if ((profile?.slogan && !profile.sloganEn) || (profile?.description && !profile.descriptionEn)) {
    english.push({ href: "/admin/complexe", label: "Le slogan ou la présentation du complexe n’a pas de version anglaise." })
  }
  const facilitiesMissing = untranslated.filter(
    (facility) =>
      !facility.nameEn ||
      (facility.description && !facility.descriptionEn) ||
      (facility.usageConditions && !facility.usageConditionsEn),
  ).length
  if (facilitiesMissing > 0) {
    english.push({
      href: "/admin/installations",
      label: `${plural(facilitiesMissing, "installation")} avec un texte sans version anglaise.`,
    })
  }
  if (pricesUntranslated > 0) {
    english.push({
      href: "/admin/installations",
      label: `${plural(pricesUntranslated, "tarif")} sans libellé anglais.`,
    })
  }

  return { facilities, customers, users, gaps, english }
}
