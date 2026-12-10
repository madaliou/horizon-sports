import { redirect } from "next/navigation"

import { ChangePasswordForm } from "@/components/auth/change-password-form"
import { getDictionary } from "@/i18n/server"
import { getAuthContext, isStaff } from "@/lib/auth/session"

export async function AccountPanel() {
  const { t, href } = await getDictionary()
  const auth = await getAuthContext()
  if (!auth) redirect(`${href("/connexion")}?next=${href("/compte")}`)
  if (isStaff(auth)) redirect("/admin")
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-4xl">{t.auth.accountTitle}</h1>
      <p>{auth.email}</p>
      <p className="text-sm text-muted">
        {t.auth.roles} : {auth.roles.join(", ")}
      </p>
      <div className="mt-6">
        <ChangePasswordForm labels={t.auth.password} />
      </div>
    </div>
  )
}
