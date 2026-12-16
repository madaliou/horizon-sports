"use client"

import { useState, type ComponentProps } from "react"

type Props = Omit<ComponentProps<"input">, "type"> & {
  showLabel?: string
  hideLabel?: string
}

// Champ de mot de passe avec un bouton pour afficher ou masquer la saisie.
export function PasswordInput({ showLabel = "Afficher", hideLabel = "Masquer", className = "", ...input }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="relative flex">
      <input {...input} type={visible ? "text" : "password"} className={`${className} w-full pr-24`} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        className="absolute inset-y-0 right-0 flex cursor-pointer items-center rounded-r-2xl px-3 text-sm text-[#2c4060]/55 underline decoration-[#c9a44a] underline-offset-4 hover:text-[#2c4060]"
      >
        {visible ? hideLabel : showLabel}
      </button>
    </span>
  )
}
