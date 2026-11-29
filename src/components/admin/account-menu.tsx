import Link from "next/link"

import { LogoutButton } from "@/components/auth/logout-button"
import { accountDisplayName, type AccountIdentity } from "@/lib/auth/display"

export function AccountMenu({ identity }: { identity: AccountIdentity }) {
  const name = accountDisplayName(identity)
  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-full py-1 pr-2 pl-1 hover:bg-background [&::-webkit-details-marker]:hidden">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-medium text-accent-foreground"
          aria-hidden
        >
          {identity.initials}
        </span>
        <span className="min-w-0 text-left">
          <span className="block max-w-32 truncate text-sm leading-tight font-medium sm:max-w-48">{name}</span>
          <span className="block max-w-32 truncate text-xs text-muted sm:max-w-48">{identity.roleLabel}</span>
        </span>
        <span className="text-muted" aria-hidden>
          ▾
        </span>
        <span className="sr-only">Compte de {name}</span>
      </summary>
      <div className="absolute right-0 z-40 mt-2 w-72 overflow-hidden rounded-2xl bg-surface py-1 shadow-lg ring-1 ring-ink/10">
        <Link
          href="/admin/profil"
          className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-background"
        >
          <span>Profil</span>
          <span className="max-w-36 truncate rounded-full bg-accent/10 px-2 py-0.5 text-[11px] text-accent">
            {identity.roleLabel}
          </span>
        </Link>
        <LogoutButton className="w-full px-4 py-3 text-left text-sm hover:bg-background" />
      </div>
    </details>
  )
}
