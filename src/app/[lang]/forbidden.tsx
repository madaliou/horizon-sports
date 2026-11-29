import Link from "next/link"

import { getDictionary } from "@/i18n/server"

export default async function ForbiddenPage() {
  const { t, href } = await getDictionary()
  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center gap-4 px-6 py-16">
      <h1 className="font-display text-4xl">{t.forbidden.title}</h1>
      <p className="text-muted">{t.forbidden.text}</p>
      <Link href={href("/compte")} className="text-sm underline decoration-line underline-offset-4">
        {t.forbidden.back}
      </Link>
    </main>
  )
}
