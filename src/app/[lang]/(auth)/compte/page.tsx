import type { Metadata } from "next"
import { Suspense } from "react"

import { LogoutButton } from "@/components/auth/logout-button"
import { getDictionary } from "@/i18n/server"

import { AccountPanel } from "./account-panel"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.auth.accountTitle, robots: { index: false } }
}

export default async function AccountPage() {
  const { t, href } = await getDictionary()
  return (
    <main className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center gap-8 px-6 py-16">
      <Suspense fallback={<p className="text-sm text-muted">{t.auth.accountLoading}</p>}>
        <AccountPanel />
      </Suspense>
      <LogoutButton label={t.auth.logout} homePath={href("/")} />
    </main>
  )
}
