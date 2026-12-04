"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, type ReactNode } from "react"

export function ReloadAtTop() {
  useEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
    if (nav?.type !== "reload") return
    const force = () => window.scrollTo(0, 0)
    force()
    const frame = requestAnimationFrame(force)
    const timer = window.setTimeout(() => {
      force()
      if ("scrollRestoration" in history) history.scrollRestoration = "auto"
    }, 80)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [])
  return null
}

export function HomeLink({
  href,
  className,
  ariaLabel,
  children,
}: {
  href: string
  className?: string
  ariaLabel?: string
  children: ReactNode
}) {
  const router = useRouter()
  return (
    <Link
      href={href}
      className={className}
      aria-label={ariaLabel}
      onClick={(event) => {
        if (window.location.pathname !== href) return
        event.preventDefault()
        if (window.location.search || window.location.hash) router.replace(href, { scroll: false })
        window.dispatchEvent(new Event("horizon:reset-booking"))
        const force = () => window.scrollTo(0, 0)
        force()
        requestAnimationFrame(force)
      }}
    >
      {children}
    </Link>
  )
}
