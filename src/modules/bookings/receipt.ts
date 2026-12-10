import "server-only"

import { connection } from "next/server"

import type { Locale } from "@/i18n/config"
import { dictionaryFor } from "@/i18n/dictionaries"
import { formatXof } from "@/lib/money"
import { prisma } from "@/lib/prisma"
import { poolOffer } from "@/modules/offers/pool"

const REFERENCE = /^HS-[0-9A-F]{8}$/

export type PublicReceipt = {
  reference: string
  lines: { label: string; value: string }[]
}

export function normalizeReference(value: string) {
  return value.trim().toUpperCase()
}

export async function getPublicReceipt(reference: string, lang: Locale): Promise<PublicReceipt | null> {
  await connection()
  const number = normalizeReference(reference)
  if (!REFERENCE.test(number)) return null
  const row = await prisma.receipt.findUnique({
    where: { number },
    select: {
      number: true,
      payment: {
        select: {
          amount: true,
          status: true,
          customer: { select: { firstName: true, lastName: true, phone: true } },
          booking: {
            select: {
              status: true,
              startsAt: true,
              endsAt: true,
              facility: { select: { name: true } },
              participants: { select: { displayName: true }, take: 1 },
            },
          },
          subscription: {
            select: {
              status: true,
              startsAt: true,
              endsAt: true,
              plan: { select: { name: true, nameEn: true, durationDays: true, sessionCount: true } },
            },
          },
          poolEntry: { select: { status: true, visitDate: true, notes: true, facility: { select: { name: true } } } },
          poolGroupVisit: { select: { status: true, visitDate: true, notes: true, facility: { select: { name: true } } } },
          poolEvent: { select: { validationStatus: true, startsAt: true, extraInfo: true, facility: { select: { name: true } } } },
        },
      },
    },
  })
  if (!row || row.payment.status !== "SUCCESS") return null
  const copy = dictionaryFor(lang).receipt
  const money = (amount: number) => (amount > 0 ? `${formatXof(amount)} ${dictionaryFor(lang).common.currency}` : copy.tariffNote)
  const guestName = row.payment.booking?.participants[0]?.displayName || customerName(row.payment.customer)
  const phone = row.payment.customer?.phone ?? ""
  const identity = [
    [copy.reference, row.number],
    [copy.guest, guestName],
    [copy.phone, phone],
  ]
  const booking = row.payment.booking
  if (booking && booking.status !== "CANCELLED" && booking.facility) {
    const locale = lang === "en" ? "en-GB" : "fr-FR"
    const clock = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" })
    return {
      reference: row.number,
      lines: [
        ...identity,
        [copy.pitch, booking.facility.name],
        [copy.when, new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(booking.startsAt)],
        [copy.time, `${clock.format(booking.startsAt)} – ${clock.format(booking.endsAt)}`],
        [copy.amount, money(row.payment.amount)],
      ].map(([label, value]) => ({ label, value })),
    }
  }
  const subscription = row.payment.subscription
  if (subscription && subscription.status !== "CANCELLED" && subscription.plan) {
    const locale = lang === "en" ? "en-GB" : "fr-FR"
    const span = subscription.plan.sessionCount === 1 ? copy.oneSession : `${subscription.plan.durationDays} ${copy.days}`
    const when = subscription.startsAt && subscription.endsAt
      ? `${new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(subscription.startsAt)} – ${new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(subscription.endsAt)}`
      : span
    return {
      reference: row.number,
      lines: [
        ...identity,
        [copy.place, copy.gym],
        [copy.formula, pickName(lang, subscription.plan.name, subscription.plan.nameEn)],
        [copy.when, when],
        [copy.amount, money(row.payment.amount)],
      ].map(([label, value]) => ({ label, value })),
    }
  }
  const pool = await poolLine(row.payment, lang)
  if (!pool) return null
  return {
    reference: row.number,
    lines: [...identity, [copy.place, pool.facility], [copy.formula, pool.formula], [copy.when, pool.when], [copy.amount, money(row.payment.amount)]].map(
      ([label, value]) => ({ label, value }),
    ),
  }
}

async function poolLine(
  payment: {
    poolEntry: { status: string; visitDate: Date; notes: string | null; facility: { name: string } } | null
    poolGroupVisit: { status: string; visitDate: Date; notes: string | null; facility: { name: string } } | null
    poolEvent: { validationStatus: string; startsAt: Date; extraInfo: string | null; facility: { name: string } } | null
  },
  lang: Locale,
) {
  const locale = lang === "en" ? "en-GB" : "fr-FR"
  const entry = payment.poolEntry
  if (entry && entry.status !== "CANCELLED") {
    return { facility: entry.facility.name, formula: await offerName(entry.notes, lang), when: new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(entry.visitDate) }
  }
  const group = payment.poolGroupVisit
  if (group && group.status !== "CANCELLED") {
    return { facility: group.facility.name, formula: await offerName(group.notes, lang), when: new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(group.visitDate) }
  }
  const event = payment.poolEvent
  if (event && event.validationStatus !== "REJECTED") {
    return { facility: event.facility.name, formula: await offerName(event.extraInfo, lang), when: new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(event.startsAt) }
  }
  return null
}

export function receiptDocument(receipt: PublicReceipt, lang: Locale) {
  const copy = dictionaryFor(lang).receipt
  const rows = receipt.lines.map((line) => [line.label, line.value])
  const body = rows
    .map(
      ([label, value]) =>
        `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`,
    )
    .join("")
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(copy.title)} ${escapeHtml(receipt.reference)}</title>
<style>
  body { margin: 0; background: #f6f1e7; color: #1c1915; font: 16px/1.5 Manrope, sans-serif; }
  main { max-width: 36rem; margin: 2.5rem auto; padding: 2rem; background: #fff; border: 1px solid rgba(30,42,74,.12); }
  h1 { margin: 0 0 .25rem; font-family: Georgia, serif; font-size: 2rem; font-weight: 500; }
  p { margin: 0 0 1.5rem; color: #1e2a4a; }
  table { width: 100%; border-collapse: collapse; }
  th { padding: .7rem 0; text-align: left; font-size: .75rem; letter-spacing: .08em; text-transform: uppercase; color: rgba(30,42,74,.55); font-weight: 600; }
  td { padding: .7rem 0; text-align: right; }
  tr { border-top: 1px solid rgba(30,42,74,.1); }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(copy.title)}</h1>
  <p>${escapeHtml(copy.present)}</p>
  <table>${body}</table>
</main>
</body>
</html>`
}

function customerName(customer: { firstName: string; lastName: string } | null) {
  if (!customer) return ""
  return customer.firstName === customer.lastName ? customer.firstName : `${customer.firstName} ${customer.lastName}`
}

function pickName(lang: Locale, fr: string, en: string | null) {
  return lang === "en" && en ? en : fr
}

async function offerName(code: string | null, lang: Locale) {
  const offer = code ? await poolOffer(code) : null
  if (!offer) return code ?? ""
  return pickName(lang, offer.name, offer.nameEn)
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}
