import "server-only"

import { ACTOR_SELECT, actorLabel } from "@/lib/audit"
import { prisma } from "@/lib/prisma"

const whenFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "medium" })

const ACTION_LABELS: Record<string, string> = {
  "complex.update": "Mise à jour du complexe",
  "facility.update": "Mise à jour d’une installation",
  "facility.schedule.create": "Ajout d’un horaire",
  "facility.schedule.update": "Modification d’un horaire",
  "facility.schedule.delete": "Suppression d’un horaire",
  "facility.price.create": "Ajout d’un tarif",
  "facility.price.update": "Modification d’un tarif",
  "facility.price.delete": "Suppression d’un tarif",
  "facility.activity.create": "Ajout d’une activité",
  "facility.activity.update": "Modification d’une activité",
  "facility.activity.delete": "Suppression d’une activité",
  "price.update": "Mise à jour d’un tarif",
  "menu.item.create": "Ajout d’un article au menu",
  "menu.item.update": "Modification d’un article du menu",
  "menu.item.delete": "Retrait d’un article du menu",
  "menu.item.move": "Réorganisation d’un article du menu",
  "menu.section.create": "Ajout d’une rubrique du menu",
  "menu.section.update": "Modification d’une rubrique du menu",
  "menu.section.delete": "Suppression d’une rubrique du menu",
  "menu.section.move": "Réorganisation d’une rubrique du menu",
  "user.create": "Création d’un compte",
  "user.update": "Modification d’un compte",
  "user.delete": "Suppression d’un compte",
  "user.password.change": "Changement de mot de passe",
  "order.confirm": "Confirmation d’une commande",
  "order.paid_online": "Paiement en ligne reçu (commande à distance)",
  "subscription.paid_online": "Paiement FedaPay reçu (abonnement gym)",
  "booking.paid_online": "Paiement FedaPay reçu (réservation de terrain)",
  "pool.paid_online": "Paiement FedaPay reçu (accès piscine)",
  "order.ready": "Commande marquée prête",
  "order.pay": "Encaissement d’une commande",
  "order.cancel": "Annulation d’une commande",
  "order.table": "Attribution d’une table",
  "spot.create": "Ajout d’une table",
  "spot.update": "Modification d’une table",
  "spot.delete": "Suppression d’une table",
  "spot.move": "Réorganisation d’une table",
  "spot.token": "Nouveau QR code d’une table",
  "order.code": "Changement du code du bar",
  "stock.count": "Inventaire ou correction de stock",
  "stock.threshold": "Modification d’un seuil de stock",
  "stock.bon.save": "Préparation d’un bon de commande",
  "stock.bon.send": "Envoi d’un bon de commande",
  "stock.receive": "Entrée de livraison en stock",
}

export type JournalEntry = {
  id: string
  when: string
  actor: string
  action: string
  detail: string | null
}

export async function listJournal(take = 200): Promise<JournalEntry[]> {
  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take,
    include: { actor: { select: ACTOR_SELECT } },
  })
  const names = await entityNames(rows)
  return rows.map((row) => ({
    id: row.id,
    when: whenFormat.format(row.createdAt),
    actor: row.actorId ? (actorLabel(row.actor) ?? "Compte inconnu") : "Site (automatique)",
    action: ACTION_LABELS[row.action] ?? row.action,
    detail: detailOf(row.metadata, row.entityType, row.entityId, names),
  }))
}

function detailOf(
  metadata: unknown,
  entityType: string,
  entityId: string | null,
  names: Map<string, string>,
) {
  if (metadata && typeof metadata === "object" && "label" in metadata) {
    const label = (metadata as { label?: unknown }).label
    if (typeof label === "string" && label.trim()) return label.trim()
  }
  if (entityId) {
    const named = names.get(`${entityType}:${entityId}`)
    if (named) return named
  }
  return null
}

async function entityNames(rows: { entityType: string; entityId: string | null }[]) {
  const ids = (type: string) =>
    [...new Set(rows.filter((row) => row.entityType === type && row.entityId).map((row) => row.entityId as string))]

  const [
    users,
    facilities,
    schedules,
    prices,
    activities,
    plans,
    items,
    sections,
    tickets,
    products,
    bons,
    spots,
  ] = await Promise.all([
    ids("User").length
      ? prisma.user.findMany({
          where: { id: { in: ids("User") } },
          select: { id: true, username: true, email: true, employee: { select: { firstName: true, lastName: true } } },
        })
      : [],
    ids("Facility").length
      ? prisma.facility.findMany({ where: { id: { in: ids("Facility") } }, select: { id: true, name: true } })
      : [],
    ids("FacilitySchedule").length
      ? prisma.facilitySchedule.findMany({
          where: { id: { in: ids("FacilitySchedule") } },
          select: { id: true, facility: { select: { name: true } } },
        })
      : [],
    ids("PriceRule").length
      ? prisma.priceRule.findMany({
          where: { id: { in: ids("PriceRule") } },
          select: { id: true, label: true, facility: { select: { name: true } } },
        })
      : [],
    ids("FacilityActivity").length
      ? prisma.facilityActivity.findMany({ where: { id: { in: ids("FacilityActivity") } }, select: { id: true, name: true } })
      : [],
    ids("SubscriptionPlan").length
      ? prisma.subscriptionPlan.findMany({ where: { id: { in: ids("SubscriptionPlan") } }, select: { id: true, name: true } })
      : [],
    ids("MenuItem").length
      ? prisma.menuItem.findMany({ where: { id: { in: ids("MenuItem") } }, select: { id: true, nameFr: true } })
      : [],
    ids("MenuSection").length
      ? prisma.menuSection.findMany({ where: { id: { in: ids("MenuSection") } }, select: { id: true, titleFr: true } })
      : [],
    ids("ServiceTicket").length
      ? prisma.serviceTicket.findMany({ where: { id: { in: ids("ServiceTicket") } }, select: { id: true, reference: true } })
      : [],
    ids("Product").length
      ? prisma.product.findMany({ where: { id: { in: ids("Product") } }, select: { id: true, name: true } })
      : [],
    ids("PurchaseOrder").length
      ? prisma.purchaseOrder.findMany({ where: { id: { in: ids("PurchaseOrder") } }, select: { id: true, number: true } })
      : [],
    ids("DiningSpot").length
      ? prisma.diningSpot.findMany({ where: { id: { in: ids("DiningSpot") } }, select: { id: true, name: true } })
      : [],
  ])

  const names = new Map<string, string>()
  for (const user of users) names.set(`User:${user.id}`, actorLabel(user) ?? "Compte")
  for (const facility of facilities) names.set(`Facility:${facility.id}`, facility.name)
  for (const schedule of schedules) names.set(`FacilitySchedule:${schedule.id}`, schedule.facility.name)
  for (const price of prices) names.set(`PriceRule:${price.id}`, `${price.facility.name} · ${price.label}`)
  for (const activity of activities) names.set(`FacilityActivity:${activity.id}`, activity.name)
  for (const plan of plans) names.set(`SubscriptionPlan:${plan.id}`, plan.name)
  for (const item of items) names.set(`MenuItem:${item.id}`, item.nameFr)
  for (const section of sections) names.set(`MenuSection:${section.id}`, section.titleFr)
  for (const ticket of tickets) names.set(`ServiceTicket:${ticket.id}`, ticket.reference)
  for (const product of products) names.set(`Product:${product.id}`, product.name)
  for (const bon of bons) names.set(`PurchaseOrder:${bon.id}`, bon.number)
  for (const spot of spots) names.set(`DiningSpot:${spot.id}`, spot.name)
  if (rows.some((row) => row.entityType === "ComplexProfile")) names.set("ComplexProfile:default", "Le complexe")
  if (rows.some((row) => row.entityType === "Setting")) names.set("Setting:bar.orderCode", "Code du bar")
  return names
}
