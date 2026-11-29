"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export function AdminNav({ items }: { items: { href: string; label: string; exact?: boolean }[] }) {
  const pathname = usePathname()
  return (
    <nav className="flex flex-wrap gap-1 px-3 py-3 md:flex-col md:flex-nowrap" aria-label="Administration">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              active
                ? "shrink-0 rounded-full bg-accent px-3 py-2 text-sm text-accent-foreground md:rounded-lg"
                : "shrink-0 rounded-full px-3 py-2 text-sm text-ink hover:bg-background md:rounded-lg"
            }
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
