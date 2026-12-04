"use client"

import { useActionState, useState } from "react"

import { formatXof } from "@/lib/money"
import { subscribeGym, type SubscribeState } from "@/modules/subscriptions/actions"

type Plan = {
  id: string
  name: string
  description: string | null
  price: number
  durationDays: number
  sessionCount: number | null
}

type Labels = {
  title: string
  lead: string
  online: string
  desk: string
  onlineHelp: string
  deskHelp: string
  plan: string
  oneSession: string
  firstName: string
  lastName: string
  phone: string
  email: string
  submitOnline: string
  submitDesk: string
  login: string
  pending: string
  invalid: string
  already: string
  successOnline: string
  successDesk: string
  successNote: string
}

export function GymSubscribe({
  plans,
  signedIn,
  loginHref,
  labels,
  currency,
  daysLabel,
}: {
  plans: Plan[]
  signedIn: boolean
  loginHref: string
  labels: Labels
  currency: string
  daysLabel: string
}) {
  const [channel, setChannel] = useState<"ONLINE" | "DESK">("ONLINE")
  const [planId, setPlanId] = useState(plans[0]?.id ?? "")
  const [state, action, pending] = useActionState(subscribeGym, null as SubscribeState)
  if (plans.length === 0) return null

  return (
    <form id="souscrire" action={action} className="scroll-mt-28 rounded-[2rem] bg-[#1e2a4a] px-5 py-8 text-[#f6edd0] md:px-10 md:py-10">
      <p className="text-[11px] tracking-[0.22em] text-[#f3e6b2] uppercase">{labels.title}</p>
      <h2 className="mt-3 max-w-xl font-display text-4xl leading-tight tracking-tight md:text-5xl">{labels.lead}</h2>
      <fieldset className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <legend className="sr-only">{labels.plan}</legend>
        {plans.map((plan) => {
          const selected = plan.id === planId
          const detail = plan.sessionCount === 1 ? labels.oneSession : `${plan.durationDays} ${daysLabel}`
          return (
            <label
              key={plan.id}
              className={`cursor-pointer rounded-2xl border p-5 transition ${selected ? "border-[#f3e6b2] bg-[#fbf6e4] text-[#1e2a4a]" : "border-white/15 bg-white/5 hover:border-white/40"}`}
            >
              <input
                className="sr-only"
                type="radio"
                name="planId"
                value={plan.id}
                checked={selected}
                onChange={() => setPlanId(plan.id)}
              />
              <span className="block font-display text-2xl tracking-tight">{plan.name}</span>
              <span className="mt-2 block font-display text-3xl">
                {formatXof(plan.price)} <span className="font-sans text-sm font-normal opacity-70">{currency}</span>
              </span>
              <span className={`mt-1 block text-sm ${selected ? "text-[#5c6478]" : "text-[#f6edd0]/70"}`}>{detail}</span>
              {plan.description ? (
                <span className={`mt-3 block text-sm leading-6 ${selected ? "text-[#5c6478]" : "text-[#f6edd0]/75"}`}>{plan.description}</span>
              ) : null}
            </label>
          )
        })}
      </fieldset>
      <fieldset className="mt-6 flex flex-wrap gap-3">
        <Channel name="ONLINE" current={channel} onPick={setChannel} label={labels.online} />
        <Channel name="DESK" current={channel} onPick={setChannel} label={labels.desk} />
      </fieldset>
      <p className="mt-3 max-w-xl text-sm leading-6 text-[#f6edd0]/75">{channel === "ONLINE" ? labels.onlineHelp : labels.deskHelp}</p>
      {channel === "DESK" ? (
        <div className="mt-5 grid max-w-2xl gap-3 sm:grid-cols-2">
          <Field label={labels.firstName} name="firstName" />
          <Field label={labels.lastName} name="lastName" />
          <Field label={labels.phone} name="phone" type="tel" />
          <Field label={labels.email} name="email" type="email" required={false} />
        </div>
      ) : null}
      {state && "error" in state ? (
        <p className="mt-4 text-sm" role="alert">
          {state.error === "already" ? labels.already : state.error === "login" ? labels.login : labels.invalid}
        </p>
      ) : null}
      {state && "ok" in state ? (
        <p className="mt-4 max-w-xl text-sm leading-6" role="status">
          {state.channel === "ONLINE" ? labels.successOnline : labels.successDesk} {state.reference}. {labels.successNote}
        </p>
      ) : null}
      {channel === "ONLINE" && !signedIn ? (
        <a href={loginHref} className="mt-6 inline-flex h-12 items-center rounded-xl bg-[#f3e6b2] px-6 text-sm font-medium text-[#1e2a4a]">
          {labels.login}
        </a>
      ) : (
        <button
          type="submit"
          disabled={pending}
          className="mt-6 h-12 rounded-xl bg-[#f3e6b2] px-6 text-sm font-medium text-[#1e2a4a] transition hover:bg-[#ead89a] disabled:opacity-60"
        >
          {pending ? labels.pending : channel === "ONLINE" ? labels.submitOnline : labels.submitDesk}
        </button>
      )}
    </form>
  )
}

function Channel({
  name,
  current,
  onPick,
  label,
}: {
  name: "ONLINE" | "DESK"
  current: "ONLINE" | "DESK"
  onPick: (value: "ONLINE" | "DESK") => void
  label: string
}) {
  const selected = current === name
  return (
    <label className={`cursor-pointer rounded-full border px-4 py-2 text-sm ${selected ? "border-[#f3e6b2] bg-[#f3e6b2] text-[#1e2a4a]" : "border-white/25 text-[#f6edd0]"}`}>
      <input className="sr-only" type="radio" name="channel" value={name} checked={selected} onChange={() => onPick(name)} />
      {label}
    </label>
  )
}

function Field({ label, name, type = "text", required = true }: { label: string; name: string; type?: string; required?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      {label}
      <input name={name} type={type} required={required} className="h-11 rounded-xl border border-white/20 bg-white px-3 text-[#1e2a4a]" />
    </label>
  )
}
