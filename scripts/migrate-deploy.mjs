// Applique les migrations Prisma en attente pendant le build Vercel de production.
// Ailleurs (Preview, build local), on ne touche pas à la base.
import { spawnSync } from "node:child_process"

if (process.env.VERCEL_ENV !== "production") {
  console.log(`[migrate] ignoré (VERCEL_ENV=${process.env.VERCEL_ENV ?? "non défini"}) : migrations appliquées seulement en production.`)
  process.exit(0)
}

console.log("[migrate] production : application des migrations en attente (prisma migrate deploy)")
const result = spawnSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit" })

if (result.status !== 0) {
  console.error("[migrate] échec : le build est interrompu, le site actuel reste en ligne.")
  process.exit(result.status ?? 1)
}
