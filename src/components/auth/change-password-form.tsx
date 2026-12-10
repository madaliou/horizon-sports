"use client"

import { useActionState } from "react"

import type { Dictionary } from "@/i18n/dictionaries"
import { changeOwnPassword, type PasswordState } from "@/modules/auth/password-actions"

import { PasswordInput } from "./password-input"

const field = "h-11 rounded-lg border border-line bg-background px-3 text-sm"
const label = "flex flex-col gap-1 text-sm"

export function ChangePasswordForm({ labels }: { labels: Dictionary["auth"]["password"] }) {
  const [state, action, pending] = useActionState(changeOwnPassword, null as PasswordState)

  return (
    <form action={action} className="flex max-w-xl flex-col gap-4">
      <h2 className="font-display text-3xl leading-none">{labels.title}</h2>
      <label className={label}>
        {labels.current}
        <PasswordInput
          name="current"
          required
          aria-label={labels.current}
          autoComplete="current-password"
          showLabel={labels.show}
          hideLabel={labels.hide}
          className={field}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          {labels.next}
          <PasswordInput
            name="next"
            required
            minLength={8}
            maxLength={72}
            aria-label={labels.next}
            autoComplete="new-password"
            showLabel={labels.show}
            hideLabel={labels.hide}
            className={field}
          />
        </label>
        <label className={label}>
          {labels.confirm}
          <PasswordInput
            name="confirm"
            required
            minLength={8}
            maxLength={72}
            aria-label={labels.confirm}
            autoComplete="new-password"
            showLabel={labels.show}
            hideLabel={labels.hide}
            className={field}
          />
        </label>
      </div>
      <p className="text-sm text-muted">{labels.hint}</p>
      {state && "error" in state ? (
        <p role="alert" className="text-sm font-medium text-[#9b2c2c]">
          {labels.errors[state.error]}
        </p>
      ) : null}
      {state && "ok" in state ? (
        <p role="status" className="text-sm font-medium text-[#27502b]">
          {labels.done}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="h-11 w-fit cursor-pointer rounded-full bg-[#1e2a4a] px-5 text-sm text-[#f6edd0] disabled:opacity-60"
      >
        {pending ? labels.pending : labels.submit}
      </button>
    </form>
  )
}
