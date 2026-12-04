const MARKS = ["football", "tennis", "basket", "gym", "pool", "table"] as const

export function LifeMarks() {
  return (
    <section className="bg-[#f6f1e7] py-16 md:py-20" aria-hidden>
      <style href="life-marks">{LIFE_CSS}</style>
      <div className="mx-auto w-full max-w-[90rem] px-5 md:px-8">
      <ul className="life-row">
        {MARKS.map((name, index) => (
          <li key={name} className={`life-seat life-seat-${index}`}>
            <span className="life-disc grid place-items-center rounded-full border border-[#c9a44a]/50 bg-[#fffdf8] text-[#1e2a4a]">
              <Mark name={name} />
            </span>
          </li>
        ))}
      </ul>
      </div>
    </section>
  )
}

function Mark({ name }: { name: (typeof MARKS)[number] }) {
  return (
    <svg viewBox="0 0 64 64" className={`life-${name} size-14 md:size-16`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {name === "football" ? (
        <>
          <circle cx="32" cy="32" r="18" />
          <path d="M32 20v6.5l6 2.2 2.2 6.2-5.2 4.6H29l-5.2-4.6 2.2-6.2 6-2.2V20" />
          <path d="M32 26.5 22.5 30M32 26.5 41.5 30M26 39.5 32 50M38 39.5 32 50" />
        </>
      ) : name === "tennis" ? (
        <>
          <g className="life-ball">
            <circle cx="15" cy="20" r="8" />
            <path d="M15 12v16M7 20h16" />
          </g>
          <ellipse cx="40" cy="34" rx="13" ry="16" transform="rotate(-32 40 34)" />
          <path d="M40 20c3 5 3 18 0 28M29 32c8 3 14 3 22 0" />
          <path d="M49 44 58 56" />
        </>
      ) : name === "basket" ? (
        <g className="life-spin">
          <circle cx="32" cy="32" r="18" />
          <path d="M32 14v36" />
          <path d="M15 23c5.6 3.6 11.4 5.4 17 5.4s11.4-1.8 17-5.4" />
          <path d="M15 41c5.6-3.6 11.4-5.4 17-5.4s11.4 1.8 17 5.4" />
        </g>
      ) : name === "gym" ? (
        <g className="life-press">
          <path d="M20 32h24" />
          <path d="M14 22v20M8 26v12" />
          <path d="M50 22v20M56 26v12" />
        </g>
      ) : name === "pool" ? (
        <>
          <circle cx="18" cy="20" r="4" />
          <path d="M21 24c7 2.4 12 1.6 18-3.2" />
          <path d="M28 22.5 40 14" />
          <g className="life-ripple">
            <path d="M6 42c4-3 8-3 12 0s8 3 12 0 8-3 12 0 8 3 12 0" />
            <path d="M6 52c4-3 8-3 12 0s8 3 12 0 8-3 12 0 8 3 12 0" />
          </g>
        </>
      ) : (
        <g className="life-glass">
          <path d="M8 8v12M12.5 8v12M17 8v12" />
          <path d="M8 20h9" />
          <path d="M12.5 20v16" />
          <ellipse cx="14" cy="44" rx="12" ry="6" />
          <ellipse cx="14" cy="44" rx="7" ry="3" />
          <path d="M36 12h18l-3 12a6 6 0 0 1-12 0L36 12Z" />
          <path d="M45 30v10" />
          <path d="M38 42h14" />
        </g>
      )}
    </svg>
  )
}

const LIFE_CSS = `
.life-row { position: relative; display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; margin: 0; padding: 0 0 2.5rem; list-style: none; }
.life-row::before { content: ""; position: absolute; top: 4.6rem; right: 8%; left: 8%; height: 1px; background: #c9a44a; }
.life-seat { position: relative; z-index: 1; display: flex; flex: 1; justify-content: center; }
.life-seat-1, .life-seat-3, .life-seat-5 { margin-top: 3.25rem; }
.life-disc { width: 5.75rem; height: 5.75rem; }
.life-seat-0 .life-disc, .life-seat-2 .life-disc, .life-seat-4 .life-disc { width: 7.25rem; height: 7.25rem; }
.life-seat .life-disc svg { width: 3.25rem; height: 3.25rem; }
.life-seat-0 .life-disc svg, .life-seat-2 .life-disc svg, .life-seat-4 .life-disc svg { width: 4rem; height: 4rem; }
@media (max-width: 720px) {
  .life-row { display: grid; grid-template-columns: repeat(3, 1fr); row-gap: 1.75rem; padding-bottom: 0; }
  .life-row::before { display: none; }
  .life-seat-1, .life-seat-3, .life-seat-5 { margin-top: 1.35rem; }
  .life-disc, .life-seat-0 .life-disc, .life-seat-2 .life-disc, .life-seat-4 .life-disc { width: 5.5rem; height: 5.5rem; }
  .life-seat .life-disc svg, .life-seat-0 .life-disc svg, .life-seat-2 .life-disc svg, .life-seat-4 .life-disc svg { width: 3.1rem; height: 3.1rem; }
}
.life-football { animation: life-bounce 2.6s ease-in-out infinite; }
.life-ball { animation: life-bounce 1.6s ease-in-out infinite; }
.life-spin { transform-origin: 32px 32px; animation: life-spin 9s linear infinite; }
.life-press { transform-origin: 32px 32px; animation: life-press 2.2s ease-in-out infinite; }
.life-ripple { animation: life-wave 2.8s ease-in-out infinite; }
.life-glass { transform-origin: 32px 36px; animation: life-tilt 4.2s ease-in-out infinite; }
.life-disc { animation: life-glow 3.6s ease-in-out infinite; }
li:nth-child(2n) .life-disc { animation-delay: .5s; }
li:nth-child(3n) .life-disc { animation-delay: 1s; }
@keyframes life-bounce {
  0%, 100% { transform: translateY(3px); }
  45% { transform: translateY(-7px); }
}
@keyframes life-spin { to { transform: rotate(360deg); } }
@keyframes life-press {
  0%, 100% { transform: scaleX(1); }
  50% { transform: scaleX(1.12); }
}
@keyframes life-wave {
  0%, 100% { transform: translateX(-2px); }
  50% { transform: translateX(3px); }
}
@keyframes life-tilt {
  0%, 100% { transform: rotate(-6deg); }
  50% { transform: rotate(6deg); }
}
@keyframes life-glow {
  0%, 100% { box-shadow: 0 12px 28px -16px rgba(30, 42, 74, 0.55); }
  50% { box-shadow: 0 16px 32px -12px rgba(201, 164, 74, 0.55); }
}
@media (prefers-reduced-motion: reduce) {
  .life-football, .life-ball, .life-spin, .life-press, .life-ripple, .life-glass, .life-disc { animation: none; }
}
`