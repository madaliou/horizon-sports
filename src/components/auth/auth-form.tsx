"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"

import type { Dictionary } from "@/i18n/dictionaries"

import { PasswordInput } from "./password-input"

type Mode = "login" | "register"
type Strings = Dictionary["form"]

const ERROR_BY_STATUS: Record<number, keyof Strings["errors"]> = {
  400: "invalid",
  401: "credentials",
  409: "exists",
  403: "forbidden",
  429: "locked",
}

export function AuthForm({
  mode,
  strings,
  accountPath,
  nextPath,
}: {
  mode: Mode
  strings: Strings
  accountPath: string
  nextPath?: string
}) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError(null)

    const payload =
      mode === "login"
        ? { identifier: form.get("identifier"), password: form.get("password") }
        : {
            firstName: form.get("firstName"),
            lastName: form.get("lastName"),
            email: form.get("email"),
            phone: form.get("phone"),
            password: form.get("password"),
          }

    const response = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    if (!response.ok) {
      const key = response.status >= 500 ? "server" : (ERROR_BY_STATUS[response.status] ?? "generic")
      setError(strings.errors[key])
      setPending(false)
      return
    }

    const destination = safeNext(nextPath) ?? (await defaultDestination(accountPath))
    router.refresh()
    router.push(destination)
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      {mode === "register" ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label={strings.firstName} name="firstName" autoComplete="given-name" />
          <Field label={strings.lastName} name="lastName" autoComplete="family-name" />
        </div>
      ) : null}
      {mode === "login" ? (
        <Field label={strings.identifier} name="identifier" autoComplete="username" />
      ) : (
        <Field label={strings.email} name="email" type="email" autoComplete="email" />
      )}
      {mode === "register" ? (
        <Field label={strings.phone} name="phone" type="tel" autoComplete="tel" required={false} />
      ) : null}
      <label className="flex flex-col gap-2 text-sm text-[#2c4060]">
        <span>{strings.password}</span>
        <PasswordInput
          name="password"
          required
          aria-label={strings.password}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          showLabel={strings.showPassword}
          hideLabel={strings.hidePassword}
          className={fieldClass}
        />
      </label>
      {error ? (
        <p className="text-sm text-[#9b2c2c]" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-1 inline-flex h-12 cursor-pointer items-center justify-center rounded-full bg-[#2c4060] px-6 text-sm text-[#f6edd0] transition hover:bg-[#c9a44a] hover:text-[#1e2a4a] disabled:opacity-60"
      >
        {pending ? strings.pending : mode === "login" ? strings.submitLogin : strings.submitRegister}
      </button>
    </form>
  )
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  required = true,
}: {
  label: string
  name: string
  type?: string
  autoComplete?: string
  required?: boolean
}) {
  return (
    <label className="flex flex-col gap-2 text-sm text-[#2c4060]">
      <span>{label}</span>
      <input name={name} type={type} required={required} autoComplete={autoComplete} className={fieldClass} />
    </label>
  )
}

const fieldClass =
  "h-12 rounded-2xl border border-[#2c4060]/15 bg-[#fffdf8] px-4 text-base text-[#1e2a4a] outline-none transition focus:border-[#c9a44a]"

async function defaultDestination(accountPath: string) {
  const response = await fetch("/api/auth/me")
  if (!response.ok) return accountPath
  const body = (await response.json()) as { user?: { staff?: boolean } }
  return body.user?.staff ? "/admin" : accountPath
}

function safeNext(value: string | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null
  return value
}
