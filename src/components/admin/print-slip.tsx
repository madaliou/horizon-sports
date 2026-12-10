"use client"

export function PrintSlipButton() {
  return (
    <button type="button" onClick={() => window.print()} className="h-11 cursor-pointer rounded-full bg-ink px-5 text-sm text-surface print:hidden">
      Imprimer
    </button>
  )
}
