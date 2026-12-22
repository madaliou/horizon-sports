import "server-only"

import QRCode from "qrcode"

import { getEnv } from "@/lib/env"

export function tableOrderUrl(token: string) {
  return `${new URL(getEnv().APP_URL).origin}/menu?table=${encodeURIComponent(token)}`
}

export async function tableQr(token: string) {
  const url = tableOrderUrl(token)
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1e2a4a", light: "#ffffff" } })
  return { url, svg }
}
