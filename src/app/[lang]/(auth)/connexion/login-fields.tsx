"use client"

import { useSearchParams } from "next/navigation"

import { AuthForm } from "@/components/auth/auth-form"
import type { Dictionary } from "@/i18n/dictionaries"

export function LoginFields({ strings, accountPath }: { strings: Dictionary["form"]; accountPath: string }) {
  const nextPath = useSearchParams().get("next") ?? undefined
  return <AuthForm mode="login" strings={strings} accountPath={accountPath} nextPath={nextPath} />
}
