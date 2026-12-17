import type { Metadata } from "next"
import Link from "next/link"

import { AuthForm } from "@/components/auth/auth-form"
import { getDictionary, pageMetadata } from "@/i18n/server"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/inscription", (t) => ({ title: t.auth.registerTitle }))
}

export default async function RegisterPage() {
  const { t, href } = await getDictionary()
  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center gap-8 px-6 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl">{t.auth.registerTitle}</h1>
        <p className="text-sm text-[#1e2a4a]/75">{t.auth.registerLede}</p>
      </div>
      <AuthForm mode="register" strings={t.form} accountPath={href("/compte")} />
      <p className="text-sm text-[#1e2a4a]/75">
        {t.auth.hasAccount}{" "}
        <Link href={href("/connexion")} className="text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
          {t.auth.signIn}
        </Link>
      </p>
    </main>
  )
}
