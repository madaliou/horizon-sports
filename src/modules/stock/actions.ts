"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { auditWrite } from "@/lib/audit"
import { requirePagePermission } from "@/lib/auth/session"

import { countBottle, countBottles, markBonSent, receiveBon, saveBon, setBottleThreshold } from "./service"

function refreshStock() {
  revalidatePath("/admin/stock")
  revalidatePath("/admin/caisse")
  revalidatePath("/admin/journal")
}

const amount = z.coerce.number().int().min(0).max(100000)

export async function countStock(formData: FormData) {
  const auth = await requirePagePermission("stock.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  const quantity = amount.safeParse(formData.get("quantity"))
  if (!id.success || !quantity.success) return { error: "Indique un nombre entier." }
  const reason = typeof formData.get("reason") === "string" ? String(formData.get("reason")) : ""
  const result = await countBottle(id.data, quantity.data, auth.id, reason)
  if (result.error) return result
  await auditWrite(auth.id, "stock.count", "Product", id.data)
  refreshStock()
  return {}
}

const countList = z.array(z.object({ id: z.string().min(1), quantity: amount })).min(1).max(200)

export async function countMany(entries: { id: string; quantity: number }[]): Promise<{ error?: string; counted?: string[]; skipped?: string[] }> {
  const auth = await requirePagePermission("stock.manage")
  const parsed = countList.safeParse(entries)
  if (!parsed.success) return { error: "Indique un nombre entier pour chaque boisson choisie." }
  const unique = [...new Map(parsed.data.map((entry) => [entry.id, entry])).values()]
  try {
    const result = await countBottles(unique, auth.id)
    if (result.counted.length === 0) {
      return { error: result.skipped.length > 0 ? `Déjà inventoriée : ${result.skipped.join(", ")}. Corrige-la depuis sa carte.` : "Boissons introuvables." }
    }
    await Promise.all(result.counted.map((productId) => auditWrite(auth.id, "stock.count", "Product", productId)))
    refreshStock()
    return result
  } catch {
    return { error: "L'inventaire n'a pas été enregistré." }
  }
}

export async function saveThreshold(formData: FormData) {
  const auth = await requirePagePermission("stock.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  const threshold = amount.safeParse(formData.get("threshold"))
  if (!id.success || !threshold.success) return
  await setBottleThreshold(id.data, threshold.data)
  await auditWrite(auth.id, "stock.threshold", "Product", id.data)
  revalidatePath("/admin/stock")
  revalidatePath("/admin/journal")
}

export async function keepBon(formData: FormData) {
  const auth = await requirePagePermission("stock.manage")
  const ids = formData.getAll("productId").map(String)
  const qtys = formData.getAll("qty")
  const lines = ids.flatMap((productId, index) => {
    const parsed = amount.safeParse(qtys[index])
    if (!parsed.success || parsed.data <= 0) return []
    return [{ productId, quantity: parsed.data }]
  })
  const saved = await saveBon(lines, auth.id)
  await Promise.all(saved.map((orderId) => auditWrite(auth.id, "stock.bon.save", "PurchaseOrder", orderId)))
  revalidatePath("/admin/stock")
  revalidatePath("/admin/journal")
}

export async function sendBon(formData: FormData) {
  const auth = await requirePagePermission("stock.manage")
  const id = z.string().min(1).safeParse(formData.get("orderId"))
  if (!id.success) return
  const sent = await markBonSent(id.data)
  if (sent) await auditWrite(auth.id, "stock.bon.send", "PurchaseOrder", id.data)
  revalidatePath("/admin/stock")
  revalidatePath("/admin/journal")
}

export async function takeDelivery(formData: FormData) {
  const auth = await requirePagePermission("stock.manage")
  const orderId = z.string().min(1).safeParse(formData.get("orderId"))
  if (!orderId.success) return { error: "Bon introuvable." }
  const ids = formData.getAll("itemId").map(String)
  const qtys = formData.getAll("got")
  const lines = ids.flatMap((itemId, index) => {
    const parsed = amount.safeParse(qtys[index])
    if (!parsed.success || parsed.data <= 0) return []
    return [{ itemId, quantity: parsed.data }]
  })
  try {
    const result = await receiveBon(orderId.data, lines, auth.id)
    if (result.error || !result.received) return { error: result.error ?? "L'entrée n'a pas été enregistrée." }
    await auditWrite(auth.id, "stock.receive", "PurchaseOrder", orderId.data)
    refreshStock()
    return { received: result.received }
  } catch {
    return { error: "L'entrée n'a pas été enregistrée." }
  }
}
