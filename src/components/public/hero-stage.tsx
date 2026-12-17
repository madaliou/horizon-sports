"use client"

import { useEffect, useState } from "react"

export type HeroSlide = { src: string | null; alt: string; name: string }

export function HeroStage({
  slides,
  fallback,
  previous,
  next,
  subtitle,
}: {
  slides: HeroSlide[]
  fallback: string
  previous: string
  next: string
  subtitle: string
}) {
  const frames = slides.length > 0 ? slides : [{ src: null, alt: fallback, name: fallback }]
  const [index, setIndex] = useState(0)
  const [reduced, setReduced] = useState(false)
  const [paused, setPaused] = useState(false)
  const current = frames[index] ?? frames[0]

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const apply = () => setReduced(media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

  useEffect(() => {
    if (reduced || paused || frames.length < 2) return
    const id = window.setInterval(() => setIndex((value) => (value + 1) % frames.length), 5000)
    return () => window.clearInterval(id)
  }, [frames.length, paused, reduced])

  function go(step: number) {
    setIndex((value) => (value + step + frames.length) % frames.length)
  }

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#3b6ba8]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="absolute inset-y-0 left-0 flex h-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{
          width: `${frames.length * 100}%`,
          transform: `translateX(-${(index * 100) / frames.length}%)`,
        }}
      >
        {frames.map((slide, slideIndex) => (
          <div key={`${slide.name}-${slideIndex}`} className="h-full" style={{ width: `${100 / frames.length}%` }}>
            {slide.src ? (
              // Photo enregistrée par l'administration, à son URL.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={slide.src} alt={slideIndex === index ? slide.alt : ""} className="h-full w-full object-cover object-center" />
            ) : (
              <div
                className="h-full w-full"
                style={{
                  backgroundImage:
                    "radial-gradient(90% 80% at 70% 15%, rgba(246,237,208,0.22), transparent 55%), linear-gradient(160deg, #5486bc, #3b6ba8 70%)",
                }}
              />
            )}
          </div>
        ))}
      </div>
      <span className="pointer-events-none absolute inset-0 bg-[#1e2a4a]/20" aria-hidden />
      <span className="pointer-events-none absolute inset-y-0 left-0 w-[70%] bg-gradient-to-r from-[#1e2a4a]/45 to-transparent md:w-[55%]" aria-hidden />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#d4e0ee] via-[#1e2a4a]/35 to-transparent" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0">
        <div className="relative mx-auto w-full max-w-[90rem] px-5 pt-8 pb-16 md:px-8 md:pb-20">
          <span className="block h-1 w-14 bg-[#c9a44a]" />
          <h1 className="mt-3 max-w-3xl font-display text-4xl tracking-tight text-[#fffdf8] [text-shadow:0_2px_18px_rgba(30,42,74,0.55)] md:text-6xl">
            {current.name}
          </h1>
          <p className="mt-3 max-w-xl text-base leading-7 text-[#fffdf8] [text-shadow:0_1px_12px_rgba(30,42,74,0.5)] md:text-lg">
            {subtitle}
          </p>
          {frames.length > 1 ? (
            <div className="pointer-events-auto mt-5 flex items-center gap-2">
              {frames.map((slide, slideIndex) => (
                <button
                  key={`${slide.name}-dot-${slideIndex}`}
                  type="button"
                  aria-label={slide.name}
                  aria-current={slideIndex === index ? "true" : undefined}
                  onClick={() => setIndex(slideIndex)}
                  className={`h-2 rounded-full transition ${slideIndex === index ? "w-7 bg-[#c9a44a]" : "w-2 bg-[#fffdf8]/55 hover:bg-[#fffdf8]"}`}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {frames.length > 1 ? (
        <>
          <StageButton label={previous} side="left" onClick={() => go(-1)} />
          <StageButton label={next} side="right" onClick={() => go(1)} />
        </>
      ) : null}
    </div>
  )
}
function StageButton({ label, side, onClick }: { label: string; side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`absolute top-[38%] z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-[#e4c56e]/70 bg-[#1e2a4a]/55 text-[#fffdf8] backdrop-blur-md transition duration-300 hover:bg-[#c9a44a] hover:text-[#1e2a4a] ${side === "left" ? "left-4 md:left-7" : "right-4 md:right-7"}`}
    >
      <svg viewBox="0 0 20 20" aria-hidden className="size-3.5">
        <path
          d={side === "left" ? "M12 5 7 10l5 5" : "M8 5l5 5-5 5"}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

