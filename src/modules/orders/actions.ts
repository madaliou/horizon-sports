"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { requirePagePermission } from "@/lib/auth/session"

import { advanceTicket, assignTable, placeServiceOrder, replaceBarCode, type PlaceOrderInput, type PlaceOrderResult } from "./service"

export async function submitMenuOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  try {
    const result = await placeServiceOrder(input)
    if (result.ok) revalidatePath("/admin/caisse")
    return result
  } catch {
    return { ok: false, error: "invalid" }
  }
}

const codeSchema = z.string().trim().regex(/^[A-Za-z0-9]{4,12}$/)

export async function updateBarCode(formData: FormData) {
  await requirePagePermission("order.manage")
  const parsed = codeSchema.safeParse(formData.get("code"))
  if (!parsed.success) return
  await replaceBarCode(parsed.data)
  revalidatePath("/admin/caisse")
}

export async function setTicketTable(formData: FormData) {
  await requirePagePermission("order.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  const table = z.string().trim().min(1).max(40).safeParse(formData.get("table"))
  if (!id.success || !table.success) return
  await assignTable(id.data, table.data)
  revalidatePath("/admin/caisse")
  revalidatePath("/admin/cuisine")
  revalidatePath("/admin/service")
}

export async function moveTicket(formData: FormData) {
  await runMove(formData)
}

export async function moveTicketResult(formData: FormData) {
  return runMove(formData)
}

async function runMove(formData: FormData) {
  const auth = await requirePagePermission("order.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  const action = z.enum(["confirm", "ready", "pay", "cancel"]).safeParse(formData.get("action"))
  const table = z.string().trim().max(40).safeParse(formData.get("table"))
  if (!id.success || !action.success) return
  try {
    const reference = await advanceTicket(id.data, action.data, table.success ? table.data : undefined, auth.id)
    revalidatePath("/admin/caisse")
    revalidatePath("/admin/cuisine")
    revalidatePath("/admin/service")
    revalidatePath("/admin/stock")
    if (action.data === "pay" && reference) redirect(`/admin/caisse/${reference}`)
  } catch (error) {
    if (error instanceof Error && error.name === "CaveShortError") return { error: error.message }
    throw error
  }
}
