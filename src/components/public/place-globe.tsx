import Link from "next/link"

import { Icon } from "./facility-icons"

type Card = { href: string; title: string; text: string; icon: string; image?: string }

export function PlaceGlobe({
  cards,
  see,
  className = "",
  grid = "md:grid-cols-3",
}: {
  cards: Card[]
  see: string
  className?: string
  grid?: string
}) {
  return (
    <div className={`place-globe ${className}`}>
      <style href="place-globe">{GLOBE_CSS}</style>
      <ul className={`grid gap-5 pt-6 pr-3 ${grid}`}>
        {cards.map((card) => (
          <li key={card.href}>
            <Link href={card.href} className="group relative flex h-full min-h-[17rem] flex-col overflow-visible rounded-2xl border border-[#1e2a4a]/20 text-[#fffdf8] md:min-h-[20rem]">
              <span className="absolute inset-0 overflow-hidden rounded-2xl">
              {card.image ? (
                <img src={card.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
              ) : (
                <span className="absolute inset-0 bg-[#3b6ba8]" />
              )}
              <span className="absolute inset-0 bg-[#1e2a4a]/15" />
              <span className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#1e2a4a]/78 via-[#1e2a4a]/35 to-transparent" />
              </span>
              <span className="place-badge pointer-events-none">
                <Icon name={card.icon} disc="bg-[#c9a44a] text-[#1e2a4a] shadow-[0_8px_18px_-6px_rgba(30,42,74,0.45)]" />
              </span>
              <span className="relative mt-auto flex flex-col px-5 pt-8 pb-6 md:px-6">
              <span className="font-display text-2xl tracking-tight text-[#fffdf8] [text-shadow:0_2px_14px_rgba(30,42,74,0.55)] md:text-3xl">{card.title}</span>
              <span className="mt-2 max-w-sm text-base leading-6 text-[#fffdf8] [text-shadow:0_1px_10px_rgba(30,42,74,0.5)]">{card.text}</span>
              <span className="mt-auto inline-flex items-center gap-2 pt-5 text-base text-[#e4c56e]">
                {see}
                <span aria-hidden className="transition group-hover:translate-x-1">
                  →
                </span>
              </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

const GLOBE_CSS = `
.place-globe li, .pitch-globe li,
.place-globe li:nth-child(1), .place-globe li:nth-child(2), .place-globe li:nth-child(3),
.pitch-globe li:nth-child(1), .pitch-globe li:nth-child(2), .pitch-globe li:nth-child(3), .pitch-globe li:nth-child(4),
.place-globe li:hover, .place-globe li:focus-within,
.place-globe li:nth-child(1):hover, .place-globe li:nth-child(1):focus-within,
.place-globe li:nth-child(2):hover, .place-globe li:nth-child(2):focus-within,
.place-globe li:nth-child(3):hover, .place-globe li:nth-child(3):focus-within,
.pitch-globe li:hover, .pitch-globe li:focus-within,
.pitch-globe li:nth-child(1):hover, .pitch-globe li:nth-child(1):focus-within,
.pitch-globe li:nth-child(2):hover, .pitch-globe li:nth-child(2):focus-within,
.pitch-globe li:nth-child(3):hover, .pitch-globe li:nth-child(3):focus-within,
.pitch-globe li:nth-child(4):hover, .pitch-globe li:nth-child(4):focus-within { transform: none !important; }
.place-globe ul, .pitch-globe ul { transform: none !important; }
.place-globe { overflow: visible; }
.place-globe ul, .pitch-globe ul { overflow: visible; }
.place-globe li { overflow: visible; }
.place-globe .place-badge {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 3;
  transform: translate(42%, -42%);
}
.place-globe a, .pitch-globe a { transition: transform 200ms ease-out, box-shadow 200ms ease-out, border-color 200ms ease-out; }
.place-globe li:hover a, .place-globe li:focus-within a,
.pitch-globe li:hover a, .pitch-globe li:focus-within a {
  position: relative;
  z-index: 2;
  transform: translateY(-6px);
  border-color: #c9a44a;
  box-shadow: 0 14px 28px -8px rgba(30, 42, 74, 0.35);
}
.place-globe a span.rounded-full, .pitch-globe a span.rounded-full { transition: background-color 200ms ease-out, color 200ms ease-out; }
.place-globe a span.rounded-full svg { animation: place-bob 3.4s ease-in-out infinite; }
.place-globe li:nth-child(2n) a span.rounded-full svg { animation-duration: 4.1s; }
.place-globe li:nth-child(3n) a span.rounded-full svg { animation-duration: 2.8s; }
@keyframes place-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}
.place-globe li:hover a span.rounded-full, .place-globe li:focus-within a span.rounded-full,
.pitch-globe li:hover a span.rounded-full, .pitch-globe li:focus-within a span.rounded-full {
  background-color: #e4c56e;
  color: #1e2a4a;
}
.pitch-cue { max-height: 0; margin-top: 0; opacity: 0; overflow: hidden; transform: translateY(4px); transition: opacity 200ms ease-out, transform 200ms ease-out, max-height 200ms ease-out, margin-top 200ms ease-out; }
.pitch-cue-arrow { display: inline-block; transition: transform 200ms ease-out; }
.pitch-globe li:hover .pitch-cue, .pitch-globe li:focus-within .pitch-cue { max-height: 1.5rem; margin-top: 0.75rem; opacity: 1; transform: none; }
.pitch-globe li:hover .pitch-cue-arrow, .pitch-globe li:focus-within .pitch-cue-arrow { transform: translateX(4px); }
@media (prefers-reduced-motion: reduce) {
  .place-globe a, .pitch-globe a, .pitch-cue, .pitch-cue-arrow { transition: none; }
  .place-globe a span.rounded-full svg { animation: none; }
  .place-globe li:hover a, .place-globe li:focus-within a,
  .pitch-globe li:hover a, .pitch-globe li:focus-within a,
  .pitch-cue, .pitch-globe li:hover .pitch-cue, .pitch-globe li:focus-within .pitch-cue { transform: none; }
}
`
