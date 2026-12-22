"use client"

import { useEffect, useId, useRef, useState } from "react"

import { fieldClass } from "@/components/site-dialog"
import { PHONE_COUNTRIES, countryByIso, flagEmoji, nationalDigits, toE164 } from "@/lib/phone"

export function PhoneField({
  label,
  countryLabel,
  locale,
}: {
  label: string
  countryLabel: string
  locale: "fr" | "en"
}) {
  const listId = useId()
  const inputId = useId()
  const root = useRef<HTMLDivElement>(null)
  const [iso, setIso] = useState("tg")
  const [national, setNational] = useState("")
  const [open, setOpen] = useState(false)
  const country = countryByIso(iso)
  const phone = national ? toE164(iso, national) : ""

  useEffect(() => {
    if (!open) return
    function close(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [open])

  return (
    <div className="flex flex-col gap-2 text-base text-[#1e2a4a]">
      <label htmlFor={inputId}>{label}</label>
      <div ref={root} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            aria-label={countryLabel}
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((current) => !current)}
            className="flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-2xl bg-white px-3 text-base text-[#1e2a4a] shadow-[inset_0_0_0_1px_#e4dccf]"
          >
            <span aria-hidden className="text-xl leading-none">
              {flagEmoji(country.iso)}
            </span>
            <span className="tabular-nums">+{country.dial}</span>
          </button>
          <input
            id={inputId}
            type="tel"
            inputMode="numeric"
            required
            autoFocus
            autoComplete="tel-national"
            value={national}
            onChange={(event) => setNational(event.target.value.replace(/[^\d\s]/g, ""))}
            onBlur={() => setNational(nationalDigits(iso, national))}
            className={fieldClass}
          />
        </div>
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="country" value={iso} />
        {open ? (
          <ul
            id={listId}
            role="listbox"
            className="max-h-56 w-full overflow-y-auto rounded-2xl bg-white py-2 shadow-[0_18px_40px_-20px_rgba(30,42,74,0.55)] ring-1 ring-[#1e2a4a]/10"
          >
            {PHONE_COUNTRIES.map((item) => (
              <li key={item.iso}>
                <button
                  type="button"
                  role="option"
                  aria-selected={item.iso === iso}
                  onClick={() => {
                    setIso(item.iso)
                    setOpen(false)
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 px-4 py-2 text-left text-base text-[#1e2a4a] hover:bg-[#fbf6e4]"
                >
                  <span aria-hidden className="text-xl leading-none">
                    {flagEmoji(item.iso)}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{locale === "en" ? item.en : item.fr}</span>
                  <span className="tabular-nums text-[#1e2a4a]/70">+{item.dial}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}
