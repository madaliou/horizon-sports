"use client"

import Form from "next/form"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type ReactNode } from "react"

import type { UserListRow, UserSort } from "@/modules/users/list"

import { DeleteUser } from "./delete-user"
import { Modal } from "./modal"
import { UserForm } from "./user-form"

export type RoleOption = { code: string; name: string }
export type UserRow = UserListRow

type View = { q: string; size: number; sort: UserSort; dir: "asc" | "desc"; page: number; pages: number; total: number }
type Dialog = { kind: "create" } | { kind: "edit"; user: UserRow } | { kind: "delete"; user: UserRow } | null

const PATH = "/admin/utilisateurs"
const DEFAULT_SIZE = 10
const SIZES = [10, 25, 50]
const STATUS_LABEL = { ACTIVE: "Actif", INVITED: "Invité", SUSPENDED: "Suspendu" } as const
const STATUS_STYLE = {
  ACTIVE: "bg-[#e3efe3] text-[#27502b]",
  INVITED: "bg-[#fbf6e4] text-[#6b5a1e]",
  SUSPENDED: "bg-[#f3dede] text-[#7a2323]",
} as const

const ROLE_BADGE_BASE = "inline-block max-w-full rounded-full px-2.5 py-0.5 text-xs leading-snug"
const ROLE_BADGE: Record<string, string> = {
  SUPER_ADMIN: "bg-[#1e2a4a] text-[#f3e6b2]",
  ADMIN: "bg-[#dfe4f1] text-[#1e2a4a]",
  MANAGER: "bg-[#f3e6b2]/70 text-[#5c4a14]",
  CLIENT: "bg-[#ece7dc] text-[#6b645c]",
}
const ROLE_BADGE_DEFAULT = "bg-[#e9efe9] text-[#2f4a33]"

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "UTC" })

// Adresse d'une vue : seules les valeurs qui diffèrent des valeurs par défaut figurent dans l'URL.
function viewHref(view: View, patch: Partial<Pick<View, "q" | "size" | "sort" | "dir" | "page">>) {
  const next = { ...view, ...patch }
  const params = new URLSearchParams()
  if (next.q) params.set("q", next.q)
  if (next.size !== DEFAULT_SIZE) params.set("taille", String(next.size))
  if (next.sort !== "user") params.set("tri", next.sort)
  if (next.dir === "desc") params.set("sens", "desc")
  if (next.page > 1) params.set("page", String(next.page))
  const query = params.toString()
  return query ? `${PATH}?${query}` : PATH
}

// 1 … 4 5 [6] 7 8 … 20
function pageNumbers(page: number, pages: number) {
  const wanted = new Set([1, pages, page - 1, page, page + 1])
  const sorted = [...wanted].filter((value) => value >= 1 && value <= pages).sort((a, b) => a - b)
  const out: (number | "gap")[] = []
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1] > 1) out.push("gap")
    out.push(value)
  })
  return out
}

export function UsersTable({
  users,
  roles,
  isSuper,
  currentUserId,
  view,
}: {
  users: UserRow[]
  roles: RoleOption[]
  isSuper: boolean
  currentUserId: string
  view: View
}) {
  const router = useRouter()
  const [dialog, setDialog] = useState<Dialog>(null)

  const roleName = new Map(roles.map((role) => [role.code, role.name]))

  // « Client » et « Super administrateur » ne se choisissent que lorsqu'ils s'appliquent.
  function optionsFor(user: UserRow | null) {
    return roles.filter((role) => {
      if (role.code === "CLIENT") return Boolean(user?.roles.includes("CLIENT"))
      if (role.code === "SUPER_ADMIN") return isSuper || Boolean(user?.roles.includes("SUPER_ADMIN"))
      return true
    })
  }

  const close = () => setDialog(null)
  const first = view.total === 0 ? 0 : (view.page - 1) * view.size + 1
  const last = Math.min(view.page * view.size, view.total)

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setDialog({ kind: "create" })}
          className="h-11 cursor-pointer rounded-full bg-[#1e2a4a] px-5 text-sm text-[#f6edd0]"
        >
          Ajouter un utilisateur
        </button>
        <Form action={PATH} className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-md">
          {view.size !== DEFAULT_SIZE ? <input type="hidden" name="taille" value={view.size} /> : null}
          {view.sort !== "user" ? <input type="hidden" name="tri" value={view.sort} /> : null}
          {view.dir === "desc" ? <input type="hidden" name="sens" value="desc" /> : null}
          <input
            type="search"
            name="q"
            defaultValue={view.q}
            key={view.q}
            placeholder="Rechercher un nom, un téléphone, un rôle…"
            aria-label="Rechercher un utilisateur"
            className="h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-sm"
          />
          <button type="submit" className="h-11 cursor-pointer rounded-full px-4 text-sm ring-1 ring-ink/15">
            Chercher
          </button>
        </Form>
        {view.q ? (
          <Link href={viewHref(view, { q: "", page: 1 })} className="text-sm underline decoration-line underline-offset-4">
            Effacer la recherche
          </Link>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-2xl bg-surface ring-1 ring-ink/10">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <Head label="Utilisateur" k="user" view={view} />
              <Head label="Téléphone" k="phone" view={view} />
              <th className="px-4 py-3 font-normal">Rôles</th>
              <Head label="Statut" k="status" view={view} />
              <Head label="Dernière connexion" k="lastLogin" view={view} className="hidden xl:table-cell" />
              <th className="sticky right-0 bg-surface px-3 py-3 text-right font-normal">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  {view.q ? "Aucun utilisateur ne correspond à la recherche." : "Aucun utilisateur."}
                </td>
              </tr>
            ) : null}
            {users.map((user) => {
              const self = user.id === currentUserId
              const locked = user.roles.includes("SUPER_ADMIN") && !isSuper
              return (
                <tr key={user.id} className="border-b border-line last:border-b-0">
                  <td className="max-w-[16rem] px-4 py-3">
                    <span className="block truncate font-medium">
                      {user.username ?? user.email}
                      {self ? <span className="ml-2 text-xs font-normal text-muted">(vous)</span> : null}
                    </span>
                    {user.username && user.email ? (
                      <span className="block truncate text-xs text-muted">{user.email}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{user.phone ?? "—"}</td>
                  <td className="min-w-[10.5rem] px-4 py-3">
                    {user.roles.length > 0 ? (
                      <span className="flex flex-wrap gap-1">
                        {user.roles.map((code) => (
                          <span key={code} className={`${ROLE_BADGE_BASE} ${ROLE_BADGE[code] ?? ROLE_BADGE_DEFAULT}`}>
                            {roleName.get(code) ?? code}
                          </span>
                        ))}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs ${STATUS_STYLE[user.status]}`}>
                      {STATUS_LABEL[user.status]}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 whitespace-nowrap text-muted xl:table-cell">
                    {user.lastLoginAt ? dateFormat.format(new Date(user.lastLoginAt)) : "Jamais"}
                  </td>
                  <td className="sticky right-0 bg-surface px-3 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={locked}
                        title={locked ? "Réservé aux super administrateurs" : undefined}
                        onClick={() => setDialog({ kind: "edit", user })}
                        className="h-9 cursor-pointer rounded-full px-3 ring-1 ring-ink/15 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        disabled={locked || self}
                        title={
                          self
                            ? "Vous ne pouvez pas supprimer votre compte"
                            : locked
                              ? "Réservé aux super administrateurs"
                              : undefined
                        }
                        onClick={() => setDialog({ kind: "delete", user })}
                        className="h-9 cursor-pointer rounded-full px-3 text-[#7a2323] ring-1 ring-[#7a2323]/30 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted" aria-live="polite">
          {view.total === 0
            ? "0 utilisateur"
            : `${first} à ${last} sur ${view.total} ${view.total > 1 ? "utilisateurs" : "utilisateur"}`}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-muted">
            Lignes par page
            <select
              value={view.size}
              onChange={(event) => router.push(viewHref(view, { size: Number(event.target.value), page: 1 }))}
              className="h-9 rounded-lg border border-line bg-surface px-2 text-ink"
            >
              {SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>

          <ul className="flex items-center gap-1">
            <li>
              <PageLink href={viewHref(view, { page: view.page - 1 })} disabled={view.page <= 1} label="Page précédente">
                Précédent
              </PageLink>
            </li>
            {pageNumbers(view.page, view.pages).map((item, index) => (
              <li key={`${item}-${index}`}>
                {item === "gap" ? (
                  <span className="px-1 text-muted" aria-hidden="true">
                    …
                  </span>
                ) : (
                  <PageLink href={viewHref(view, { page: item })} current={item === view.page} label={`Page ${item}`}>
                    {item}
                  </PageLink>
                )}
              </li>
            ))}
            <li>
              <PageLink
                href={viewHref(view, { page: view.page + 1 })}
                disabled={view.page >= view.pages}
                label="Page suivante"
              >
                Suivant
              </PageLink>
            </li>
          </ul>
        </div>
      </nav>

      {dialog?.kind === "create" ? (
        <Modal title="Nouvel utilisateur" onClose={close}>
          <UserForm user={null} roles={optionsFor(null)} self={false} onDone={close} onCancel={close} />
        </Modal>
      ) : null}
      {dialog?.kind === "edit" ? (
        <Modal key={dialog.user.id} title="Modifier l’utilisateur" onClose={close}>
          <UserForm
            user={dialog.user}
            roles={optionsFor(dialog.user)}
            self={dialog.user.id === currentUserId}
            onDone={close}
            onCancel={close}
          />
        </Modal>
      ) : null}
      {dialog?.kind === "delete" ? (
        <Modal key={dialog.user.id} title="Supprimer l’utilisateur" onClose={close}>
          <DeleteUser user={dialog.user} onDone={close} onCancel={close} />
        </Modal>
      ) : null}
    </>
  )
}

function PageLink({
  href,
  children,
  label,
  current = false,
  disabled = false,
}: {
  href: string
  children: ReactNode
  label: string
  current?: boolean
  disabled?: boolean
}) {
  const base = "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3"
  if (disabled) {
    return (
      <span aria-disabled="true" className={`${base} text-muted opacity-40`}>
        {children}
      </span>
    )
  }
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      className={current ? `${base} bg-[#1e2a4a] text-[#f6edd0]` : `${base} ring-1 ring-ink/15 hover:bg-ink/5`}
    >
      {children}
    </Link>
  )
}

function Head({ label, k, view, className = "" }: { label: string; k: UserSort; view: View; className?: string }) {
  const active = view.sort === k
  const nextDir = active && view.dir === "asc" ? "desc" : "asc"
  return (
    <th
      className={`px-4 py-3 font-normal ${className}`}
      aria-sort={active ? (view.dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <Link href={viewHref(view, { sort: k, dir: nextDir, page: 1 })} className="whitespace-nowrap hover:text-ink">
        {label}
        <span aria-hidden="true" className="ml-1">
          {active ? (view.dir === "asc" ? "↑" : "↓") : ""}
        </span>
      </Link>
    </th>
  )
}
