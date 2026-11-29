import type { ReactNode } from "react"

export function TextPage({ eyebrow, title, children }: { eyebrow?: string; title: string; children: ReactNode }) {
  return (
    <article className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 py-16 md:py-24">
      <header className="flex flex-col gap-3">
        {eyebrow ? <p className="text-sm tracking-[0.16em] text-muted uppercase">{eyebrow}</p> : null}
        <h1 className="font-display text-5xl leading-none">{title}</h1>
      </header>
      <div className="flex flex-col gap-4 text-base leading-7">{children}</div>
    </article>
  )
}
