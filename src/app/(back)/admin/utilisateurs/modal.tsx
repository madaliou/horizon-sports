"use client"

import { useId, type ReactNode } from "react"

// Fenêtre modale basée sur l'élément <dialog> : focus piégé, fermeture par Échap, fond inerte.
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId()
  return (
    <dialog
      ref={(element) => {
        if (element && !element.open) element.showModal()
      }}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="m-auto w-[min(34rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-background p-0 text-ink shadow-xl backdrop:bg-black/40"
    >
      <div className="p-5 md:p-6">
        <h2 id={titleId} className="font-display text-3xl leading-none">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  )
}
