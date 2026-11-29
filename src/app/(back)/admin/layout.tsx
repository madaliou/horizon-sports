import type { ReactNode } from "react"
import { Suspense } from "react"

import { AdminFrame } from "@/components/admin/admin-frame"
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
  return <AdminFrame auth={auth}>{children}</AdminFrame>
}
