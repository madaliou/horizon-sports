"use client"

import { useRouter } from "next/navigation"

export function LogoutButton({ label = "Se déconnecter", homePath = "/" }: { label?: string; homePath?: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      className="text-sm underline decoration-line underline-offset-4"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" })
        router.refresh()
        router.push(homePath)
      }}
    >
      {label}
    </button>
  )
}
