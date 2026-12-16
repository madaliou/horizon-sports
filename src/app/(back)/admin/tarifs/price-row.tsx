"use client"

import { useActionState } from "react"

import type { FormState } from "@/modules/facilities/actions"
import { updateGymPlan, updatePriceRule } from "@/modules/pricing/actions"

export function PriceRow({
  kind,
  id,
  label,
  detail,
  amount,
  active,
  activeLabel,
}: {
  kind: "rule" | "plan"
  id: string
  label: string
  detail?: string | null
  amount: number
  active: boolean
  activeLabel: string
}) {
  const [state, action, pending] = useActionState(kind === "rule" ? updatePriceRule : updateGymPlan, null as FormState)
  return (
    <form
      action={action}
      className="grid gap-3 border-b border-line py-3 sm:grid-cols-[1fr_11rem_auto_auto] sm:items-center"
    >
      <input type="hidden" name="id" value={id} />
      <div className="min-w-0">
        <p className="truncate">{label}</p>
        {detail ? <p className="truncate text-sm text-[#1e2a4a]">{detail}</p> : null}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <span className="sr-only">Montant de « {label} » en francs CFA</span>
        <input
          name="amount"
          defaultValue={String(amount)}
          inputMode="numeric"
          autoComplete="off"
          aria-label={`Montant de ${label}`}
          className="h-11 w-full rounded-lg border border-line bg-background px-3 text-right text-sm tabular-nums"
        />
        <span className="shrink-0 text-[#1e2a4a]">F CFA</span>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={active} />
        {activeLabel}
      </label>
      <button
        type="submit"
        disabled={pending}
        className="h-11 w-fit cursor-pointer rounded-full bg-[#1e2a4a] px-4 text-sm text-[#f6edd0] disabled:opacity-60"
      >
        Enregistrer
      </button>
      {state && "error" in state ? (
        <p role="alert" className="text-sm font-medium text-[#9b2c2c] sm:col-span-4">
          {state.error}
        </p>
      ) : null}
      {state && "ok" in state ? (
        <p role="status" className="text-sm text-accent sm:col-span-4">
          Enregistré.
        </p>
      ) : null}
    </form>
  )
}
