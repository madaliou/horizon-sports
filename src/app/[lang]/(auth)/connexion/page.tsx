import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { getDictionary, pageMetadata } from "@/i18n/server"

import { LoginFields } from "./login-fields"

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/connexion", (t) => ({ title: t.auth.loginTitle }))
}

export default async function LoginPage() {
  const { t, href } = await getDictionary()
  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center gap-8 px-6 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl">{t.auth.loginTitle}</h1>
        <p className="text-sm text-muted">{t.auth.loginLede}</p>
      </div>
      <Suspense fallback={<p className="text-sm text-muted">{t.common.loading}</p>}>
        <LoginFields strings={t.form} accountPath={href("/compte")} />
      </Suspense>
      <p className="text-sm text-muted">
        {t.auth.noAccount}{" "}
        <Link href={href("/inscription")} className="text-ink underline decoration-line underline-offset-4">
          {t.auth.createAccount}
        </Link>
      </p>
    </main>
  )
}
