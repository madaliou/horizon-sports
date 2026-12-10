"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { requirePagePermission } from "@/lib/auth/session"

import { countBottle, markBonSent, receiveBon, saveBon, setBottleThreshold } from "./service"

const amount = z.coerce.number().int().min(0).max(100000)

export async function countStock(formData: FormData) {
  const auth = await requirePagePermission("stock.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  const quantity = amount.safeParse(formData.get("quantity"))
  if (!id.success || !quantity.success) return { error: "Indique un nombre entier." }
  const reason = typeof formData.get("reason") === "string" ? String(formData.get("reason")) : ""
  const result = await countBottle(id.data, quantity.data, auth.id, reason)
  if (result.error) return result
  revalidatePath("/admin/stock")
  revalidatePath("/admin/caisse")
  return {}
}

export async function saveThreshold(formData: FormData) {
  await requirePagePermission("stock.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  const threshold = amount.safeParse(formData.get("threshold"))
  if (!id.success || !threshold.success) return
  await setBottleThreshold(id.data, threshold.data)
  revalidatePath("/admin/stock")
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
  await saveBon(lines, auth.id)
  revalidatePath("/admin/stock")
}

export async function sendBon(formData: FormData) {
  await requirePagePermission("stock.manage")
  const id = z.string().min(1).safeParse(formData.get("orderId"))
  if (!id.success) return
  await markBonSent(id.data)
  revalidatePath("/admin/stock")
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
    revalidatePath("/admin/stock")
    revalidatePath("/admin/caisse")
    return { received: result.received }
  } catch {
    return { error: "L'entrée n'a pas été enregistrée." }
  }
}
