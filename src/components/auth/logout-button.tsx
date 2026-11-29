"use client"

import { useRouter } from "next/navigation"

export function LogoutButton({
  label = "Se déconnecter",
  homePath = "/",
  className = "text-sm underline decoration-line underline-offset-4",
}: {
  label?: string
  homePath?: string
  className?: string
}) {
  const router = useRouter()
  return (
    <button
      type="button"
      className={className}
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
