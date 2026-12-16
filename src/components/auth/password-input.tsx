"use client"

import { useState, type ComponentProps } from "react"

type Props = Omit<ComponentProps<"input">, "type"> & {
  showLabel?: string
  hideLabel?: string
}

// Champ de mot de passe : l’œil affiche ou masque la saisie.
export function PasswordInput({ showLabel = "Afficher", hideLabel = "Masquer", className = "", ...input }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="relative flex">
      <input {...input} type={visible ? "text" : "password"} className={`${className} w-full pe-12`} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? hideLabel : showLabel}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center rounded-r-2xl text-[#2c4060]/55 transition hover:text-[#c9a44a]"
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </span>
  )
}

function EyeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M2.5 12s3.6-7 9.5-7 9.5 7 9.5 7-3.6 7-9.5 7-9.5-7-9.5-7Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M9.9 5.2A10.6 10.6 0 0 1 12 5c5.9 0 9.5 7 9.5 7a16.6 16.6 0 0 1-3.4 4.1M6.7 6.9C4.2 8.6 2.5 12 2.5 12S6.1 19 12 19c1.5 0 2.9-.4 4.1-1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10.6 10.6a2.7 2.7 0 0 0 3.8 3.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
