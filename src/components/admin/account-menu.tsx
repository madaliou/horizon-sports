import Link from "next/link"

import { LogoutButton } from "@/components/auth/logout-button"
import { accountDisplayName, type AccountIdentity } from "@/lib/auth/display"

export function AccountMenu({ identity }: { identity: AccountIdentity }) {
  const name = accountDisplayName(identity)
  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-full py-1 pr-2 pl-1 transition hover:bg-[#1e2a4a]/6 [&::-webkit-details-marker]:hidden">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full bg-[#1e2a4a] text-sm font-medium text-[#f6edd0] ring-2 ring-[#c9a44a]"
          aria-hidden
        >
          {identity.initials}
        </span>
        <span className="min-w-0 text-left">
          <span className="block max-w-32 truncate text-sm leading-tight font-medium sm:max-w-48">{name}</span>
          <span className="block max-w-32 truncate text-sm text-[#1e2a4a] sm:max-w-48">{identity.roleLabel}</span>
        </span>
        <span className="text-[#1e2a4a]" aria-hidden>
          ▾
        </span>
        <span className="sr-only">Compte de {name}</span>
      </summary>
      <div className="admin-pop absolute right-0 z-40 mt-2 w-72 overflow-hidden rounded-2xl bg-[#fffdf8] py-1 shadow-lg ring-1 ring-[#1e2a4a]/10">
        <span className="block h-1 bg-[#c9a44a]" />
        <Link
          href="/admin/profil"
          className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-[#1e2a4a] transition hover:bg-[#f6f1e7]"
        >
          <span>Profil</span>
          <span className="max-w-36 truncate rounded-full bg-[#1e2a4a]/8 px-2 py-0.5 text-[11px] text-[#1e2a4a]">
            {identity.roleLabel}
          </span>
        </Link>
        <LogoutButton className="w-full cursor-pointer px-4 py-3 text-left text-sm text-[#1e2a4a] transition hover:bg-[#f6f1e7]" />
      </div>
    </details>
  )
}
