import Link from "next/link"

import { getDictionary } from "@/i18n/server"

export default async function PublicNotFound() {
  const { t, href } = await getDictionary()
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-5 py-24">
      <h1 className="font-display text-5xl">{t.notFound.title}</h1>
      <Link href={href("/")} className="text-sm underline decoration-line underline-offset-4">
        {t.notFound.back}
      </Link>
    </main>
  )
}
