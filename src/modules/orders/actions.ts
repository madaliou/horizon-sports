"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { auditWrite } from "@/lib/audit"
import { requirePagePermission } from "@/lib/auth/session"
import { prisma } from "@/lib/prisma"

import { remotePaymentState, simulateRemotePayment, type RemotePaymentState } from "./remote-payment"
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

const paymentRef = z.string().regex(/^PAY-[A-F0-9]{16}$/)

export async function checkOrderPayment(reference: string): Promise<RemotePaymentState | null> {
  const parsed = paymentRef.safeParse(reference)
  if (!parsed.success) return null
  try {
    return await remotePaymentState(parsed.data, true)
  } catch {
    return "pending"
  }
}

export async function simulateOrderPayment(reference: string, outcome: "paid" | "failed"): Promise<RemotePaymentState | null> {
  const parsed = paymentRef.safeParse(reference)
  if (!parsed.success || (outcome !== "paid" && outcome !== "failed")) return null
  return simulateRemotePayment(parsed.data, outcome)
}

const codeSchema = z.string().trim().regex(/^[A-Za-z0-9]{4,12}$/)

export async function updateBarCode(formData: FormData) {
  const auth = await requirePagePermission("order.manage")
  const parsed = codeSchema.safeParse(formData.get("code"))
  if (!parsed.success) return
  await replaceBarCode(parsed.data)
  await auditWrite(auth.id, "order.code", "Setting", "bar.orderCode")
  revalidatePath("/admin/caisse")
  revalidatePath("/admin/journal")
}

export async function setTicketTable(formData: FormData) {
  const auth = await requirePagePermission("order.manage")
  const id = z.string().min(1).safeParse(formData.get("id"))
  const table = z.string().trim().min(1).max(80).safeParse(formData.get("table"))
  if (!id.success || !table.success) return
  const before = await prisma.serviceTicket.findUnique({
    where: { id: id.data },
    select: { id: true, reference: true, tableLabel: true },
  })
  await assignTable(id.data, table.data)
  const after = await prisma.serviceTicket.findUnique({ where: { id: id.data }, select: { tableLabel: true } })
  if (before && after && after.tableLabel !== before.tableLabel) {
    await auditWrite(auth.id, "order.table", "ServiceTicket", before.id, { label: before.reference })
  }
  revalidatePath("/admin/caisse")
  revalidatePath("/admin/cuisine")
  revalidatePath("/admin/service")
  revalidatePath("/admin/journal")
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
  const table = z.string().trim().max(80).safeParse(formData.get("table"))
  if (!id.success || !action.success) return
  try {
    const before = await prisma.serviceTicket.findUnique({
      where: { id: id.data },
      select: { id: true, reference: true, status: true, tableLabel: true },
    })
    const reference = await advanceTicket(id.data, action.data, table.success ? table.data : undefined, auth.id)
    const after = await prisma.serviceTicket.findUnique({
      where: { id: id.data },
      select: { status: true, tableLabel: true },
    })
    if (before && after && (after.status !== before.status || after.tableLabel !== before.tableLabel)) {
      await auditWrite(auth.id, `order.${action.data}`, "ServiceTicket", before.id, { label: before.reference })
    }
    revalidatePath("/admin/caisse")
    revalidatePath("/admin/cuisine")
    revalidatePath("/admin/service")
    revalidatePath("/admin/stock")
    revalidatePath("/admin/journal")
    revalidatePath("/admin/paiements")
    if (action.data === "pay" && reference) redirect(`/admin/caisse/${reference}`)
  } catch (error) {
    if (error instanceof Error && error.name === "CaveShortError") return { error: error.message }
    throw error
  }
}
