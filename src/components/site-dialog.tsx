"use client"

import { useId, useState, type ReactNode } from "react"

const DIALOG_CSS = `
@keyframes site-dialog-in { from { opacity: 0; transform: translateY(18px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes site-veil-in { from { opacity: 0; } to { opacity: 1; } }
.site-dialog { animation: site-dialog-in 0.4s cubic-bezier(0.22, 1, 0.36, 1) both; }
.site-dialog::backdrop { background: rgb(30 42 74 / 0.55); animation: site-veil-in 0.28s ease both; }
@media (prefers-reduced-motion: reduce) {
  .site-dialog, .site-dialog::backdrop { animation: none; }
}
`

export const cancelClass =
  "inline-flex h-11 cursor-pointer items-center rounded-full bg-[#f6f1e7] px-5 text-base text-[#1e2a4a] disabled:opacity-50"
export const dangerClass =
  "inline-flex h-11 cursor-pointer items-center rounded-full bg-[#9b2c2c] px-5 text-base text-[#fffdf8] disabled:opacity-60"
export const primaryClass =
  "inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#3b6ba8] px-5 text-base text-[#fffdf8] disabled:opacity-60"
export const fieldClass =
  "h-12 w-full rounded-2xl bg-white px-4 text-base text-[#1e2a4a] shadow-[inset_0_0_0_1px_#e4dccf] outline-none transition focus:shadow-[inset_0_0_0_1px_#c9a44a]"

export function SiteDialog({
  title,
  text,
  onClose,
  locked = false,
  children,
}: {
  title: string
  text?: string
  onClose: () => void
  locked?: boolean
  children?: ReactNode
}) {
  const titleId = useId()
  return (
    <dialog
      ref={(element) => {
        if (element && !element.open) element.showModal()
      }}
      aria-labelledby={titleId}
      aria-busy={locked || undefined}
      onCancel={(event) => {
        if (locked) event.preventDefault()
      }}
      onClose={() => {
        if (!locked) onClose()
      }}
      onClick={(event) => {
        if (locked) return
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      className="site-dialog m-auto w-[min(32rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-[1.75rem] bg-[#fffdf8] p-0 text-[#1e2a4a] shadow-[0_40px_90px_-28px_rgba(30,42,74,0.6)]"
    >
      <style href="site-dialog">{DIALOG_CSS}</style>
      <span className="block h-1 bg-[#c9a44a]" />
      <div className="px-6 py-6 md:px-8 md:py-7">
        <h2 id={titleId} className="font-display text-3xl leading-none tracking-tight md:text-4xl">
          {title}
        </h2>
        {text ? <p className="mt-3 text-base leading-7 text-[#2c3344]">{text}</p> : null}
        {children}
      </div>
    </dialog>
  )
}

export function ConfirmAction({
  action,
  fields,
  trigger,
  title,
  text,
  confirmLabel = "Retirer",
  cancelLabel = "Annuler",
  triggerClassName = "cursor-pointer text-sm text-[#9b2c2c] underline decoration-[#eadfb4] underline-offset-4",
}: {
  action: (formData: FormData) => void | Promise<void>
  fields: Record<string, string>
  trigger: string
  title: string
  text: string
  confirmLabel?: string
  cancelLabel?: string
  triggerClassName?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={triggerClassName}>
        {trigger}
      </button>
      {open ? (
        <SiteDialog title={title} text={text} onClose={() => setOpen(false)}>
          <form action={action} className="mt-6 flex flex-wrap items-center gap-3">
            {Object.entries(fields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <button type="button" onClick={() => setOpen(false)} className={cancelClass}>
              {cancelLabel}
            </button>
            <button type="submit" className={dangerClass}>
              {confirmLabel}
            </button>
          </form>
        </SiteDialog>
      ) : null}
    </>
  )
}
