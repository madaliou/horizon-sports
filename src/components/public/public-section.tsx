import type { ReactNode } from "react"

export function PublicSection({
  eyebrow,
  title,
  lede,
  compact = false,
  children,
}: {
  eyebrow?: string
  title: string
  lede?: string
  compact?: boolean
  children: ReactNode
}) {
  return (
    <article className={`mx-auto w-full max-w-[90rem] px-5 md:px-8 ${compact ? "py-6 md:py-20" : "py-14 md:py-20"}`}>
      <header className="max-w-3xl">
        <span className="block h-1 w-14 bg-[#c9a44a]" />
        {eyebrow ? <p className="mt-4 text-[11px] tracking-[0.16em] text-[#1e2a4a]/55 uppercase">{eyebrow}</p> : null}
        <h1 className={`mt-3 font-display tracking-tight text-[#1e2a4a] ${compact ? "text-3xl md:text-6xl" : "text-4xl md:text-6xl"}`}>{title}</h1>
        {lede ? <p className={`mt-3 max-w-2xl text-[#5c6478] md:mt-4 ${compact ? "text-base leading-6 md:text-lg md:leading-7" : "text-lg leading-7"}`}>{lede}</p> : null}
      </header>
      <div className={compact ? "mt-6 md:mt-12" : "mt-12"}>{children}</div>
    </article>
  )
}
