import type { ReactNode } from "react"

// Icônes du menu d'administration : traits de 1,6 px, 24 × 24, couleur héritée du texte.
const ICONS = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ),
  complexe: (
    <>
      <path d="M3 21h18" />
      <path d="M5 21V8l7-4.5L19 8v13" />
      <path d="M9.5 21v-5.5h5V21" />
      <path d="M12 9.5h.01" />
    </>
  ),
  installations: (
    <>
      <path d="M12 21s-7-6.2-7-11.2a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.8" r="2.5" />
    </>
  ),
  tarifs: (
    <>
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
      <circle cx="7.5" cy="7.5" r="1" />
    </>
  ),
  caisse: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  service: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8Z" />
      <path d="M10.3 21a2 2 0 0 0 3.4 0" />
    </>
  ),
  cuisine: (
    <>
      <path d="M7 3v18" />
      <path d="M4 3v5a3 3 0 0 0 6 0V3" />
      <path d="M17 21V3c-2.5 1.5-4 4.5-4 8h4" />
    </>
  ),
  stock: (
    <>
      <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
      <path d="m3 8 9 5 9-5" />
      <path d="M12 13v8" />
    </>
  ),
  clients: (
    <>
      <circle cx="9.5" cy="8" r="3.5" />
      <path d="M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" />
      <path d="M16.5 4.6a3.5 3.5 0 0 1 0 6.8" />
      <path d="M21 20v-1a4 4 0 0 0-3-3.9" />
    </>
  ),
  vitrine: (
    <>
      <path d="M4 9.5 5.5 4h13L20 9.5" />
      <path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" />
      <path d="M5 12.5V20h14v-7.5" />
      <path d="M10 20v-4.5h4V20" />
    </>
  ),
  carte: (
    <>
      <path d="M7 3.5h10a1 1 0 0 1 1 1V20l-3-1.6L12 20l-3-1.6L6 20V4.5a1 1 0 0 1 1-1Z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),
  utilisateurs: (
    <>
      <path d="M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6l-8-3Z" />
      <circle cx="12" cy="10" r="2.2" />
      <path d="M8.5 16.2a3.5 3.5 0 0 1 7 0" />
    </>
  ),
  tables: (
    <>
      <rect x="3" y="8" width="18" height="3" rx="1" />
      <path d="M6 11v8M18 11v8M12 11v8" />
    </>
  ),
  paiements: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M3 10h18" />
      <path d="M7 14h4" />
    </>
  ),
  journal: (
    <>
      <path d="M8 4h11v16H8a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z" />
      <path d="M8 4v16" />
      <path d="M12 9h5M12 13h5" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type AdminIconName = keyof typeof ICONS

export function AdminIcon({ name, className = "" }: { name: AdminIconName; className?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`shrink-0 ${className}`}
    >
      {ICONS[name]}
    </svg>
  )
}
