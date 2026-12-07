import type { ReactNode } from "react"

export function PublicSection({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow?: string
  title: string
  lede?: string
  children: ReactNode
}) {
  return (
    <article className="mx-auto w-full max-w-[90rem] px-5 py-14 md:px-8 md:py-20">
      <header className="max-w-3xl">
        <span className="block h-1 w-14 bg-[#c9a44a]" />
        {eyebrow ? <p className="mt-4 text-[11px] tracking-[0.16em] text-[#1e2a4a]/55 uppercase">{eyebrow}</p> : null}
        <h1 className="mt-3 font-display text-4xl tracking-tight text-[#1e2a4a] md:text-6xl">{title}</h1>
        {lede ? <p className="mt-4 max-w-2xl text-lg leading-7 text-[#5c6478]">{lede}</p> : null}
      </header>
      <div className="mt-12">{children}</div>
    </article>
  )
}
