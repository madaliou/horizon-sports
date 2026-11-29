import type { ReactNode } from "react"
import { Suspense } from "react"

import { AdminFrame } from "@/components/admin/admin-frame"
import { getAccountIdentity } from "@/lib/auth/identity"
import { requireStaff } from "@/lib/auth/session"

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="px-6 py-16 text-sm text-muted">Ouverture de l’administration…</p>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  )
}

async function AdminGate({ children }: { children: ReactNode }) {
  const auth = await requireStaff()
  const identity = await getAccountIdentity(auth.id)
  return (
    <AdminFrame auth={auth} identity={identity}>
      {children}
    </AdminFrame>
  )
}
