import "server-only"

import { z } from "zod"

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  APP_URL: z.url(),
  PAYGATE_API_KEY: z.string().trim().optional(),
  FEDAPAY_ENV: z.enum(["sandbox", "live"]).optional(),
  FEDAPAY_SECRET_KEY: z.string().trim().optional(),
  FEDAPAY_PUBLIC_KEY: z.string().trim().optional(),
})

export type AppEnv = z.infer<typeof schema>

let cached: AppEnv | null = null

export function getEnv(): AppEnv {
  if (cached) return cached
  const parsed = schema.safeParse(process.env)
  if (!parsed.success) {
    const names = [...new Set(parsed.error.issues.map((issue) => issue.path.map(String).join(".")))]
    throw new Error(`Variables d'environnement incomplètes ou invalides : ${names.join(", ")}.`)
  }
  cached = parsed.data
  return cached
}

/** Origine publique du site, sans chemin. Les retours FedaPay doivent rester sur cette origine. */
export function appOrigin() {
  return new URL(getEnv().APP_URL).origin
}
