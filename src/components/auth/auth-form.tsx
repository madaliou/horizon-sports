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
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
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
      <label className="flex flex-col gap-1.5 text-sm">
        <span>{strings.password}</span>
        <PasswordInput
          name="password"
          required
          aria-label={strings.password}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          showLabel={strings.showPassword}
          hideLabel={strings.hidePassword}
          className="h-11 rounded-xl border border-line bg-surface px-3 outline-none focus:border-accent"
        />
      </label>
      {error ? (
        <p className="text-sm text-ink" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 h-11 rounded-full bg-accent px-5 text-sm font-medium text-accent-foreground disabled:opacity-60"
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
    <label className="flex flex-col gap-1.5 text-sm">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        className="h-11 rounded-xl border border-line bg-surface px-3 outline-none focus:border-accent"
      />
    </label>
  )
}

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
