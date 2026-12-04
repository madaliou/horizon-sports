export function markFor(path: string) {
  if (path.includes("/tennis")) return "tennis"
  if (path.includes("/basketball")) return "basket"
  if (path.includes("football")) return "football"
  return "football"
}

export function pitchOrder(path: string) {
  if (path.includes("petit-terrain-de-football")) return 1
  if (path.includes("football")) return 0
  if (path.includes("/tennis")) return 2
  if (path.includes("/basketball")) return 3
  return 4
}

export function Icon({ name, disc = "bg-[#e7f0e4] text-accent", small = false, compact = false }: { name: string; disc?: string; small?: boolean; compact?: boolean }) {
  const mark = (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={small ? "size-[18px]" : compact ? "size-5" : name === "table" ? "size-10" : "size-7"}>
      {name === "pool" ? (
        <>
          <circle cx="7.5" cy="7.2" r="1.4" />
          <path d="M8.8 8.8c2.4.8 4.3.6 6.4-.6 1.2-.7 2.4-.5 3.4.5" />
          <path d="M11.2 8 14.6 5.2" />
          <path d="M3 17.2c1.6-1.2 3.1-1.2 4.7 0s3.1 1.2 4.7 0 3.1-1.2 4.7 0 3.1 1.2 4.7 0" />
        </>
      ) : name === "table" ? (
        <>
          <path d="M3.2 3.6v3.8M4.7 3.6v3.8M6.2 3.6v3.8" />
          <path d="M3.2 7.4h3" />
          <path d="M4.7 7.4v5.4" />
          <ellipse cx="5.2" cy="16.6" rx="4.4" ry="2.15" />
          <ellipse cx="5.2" cy="16.6" rx="2.5" ry="1" />
          <path d="M12.4 4.4h7.4l-1.2 4.5a2.5 2.5 0 0 1-5 0L12.4 4.4Z" />
          <path d="M16.1 11.4v3.2" />
          <path d="M14 15.4h4.2" />
        </>
      ) : name === "gym" ? (
        <>
          <path d="M8.2 12h7.6" />
          <path d="M6.4 9.2v5.6M4.4 10.2v3.6" />
          <path d="M17.6 9.2v5.6M19.6 10.2v3.6" />
        </>
      ) : name === "tennis" ? (
        <>
          <circle cx="9" cy="9" r="5" />
          <path d="M9 4.8v8.4M4.8 9h8.4" />
          <path d="M12.6 12.6 19 19" />
        </>
      ) : name === "basket" ? (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4v16" />
          <path d="M4.6 8.4c2.4 1.5 4.8 2.2 7.4 2.2s5-.7 7.4-2.2" />
          <path d="M4.6 15.6c2.4-1.5 4.8-2.2 7.4-2.2s5 .7 7.4 2.2" />
        </>
      ) : (
        <>
          <rect x="3.5" y="6" width="17" height="12" rx="1.5" />
          <path d="M12 6v12" />
          <circle cx="12" cy="12" r="2.6" />
        </>
      )}
    </svg>
  )
  if (small) return mark
  return <span className={`grid place-items-center rounded-full ${compact ? "size-11" : "size-14"} ${disc}`}>{mark}</span>
}
