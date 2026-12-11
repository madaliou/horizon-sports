"use client"

import { useActionState, useState, useTransition, type FormEvent } from "react"

import { PasswordInput } from "@/components/auth/password-input"
import { createUser, updateUser, type UserFormState } from "@/modules/users/actions"

import { SessionLost } from "./session-lost"
import type { RoleOption, UserRow } from "./users-table"

const field = "h-11 rounded-lg border border-line bg-background px-3 text-sm"
const label = "flex flex-col gap-1 text-sm"

export function UserForm({
  user,
  roles,
  self,
  onDone,
  onCancel,
}: {
  user: UserRow | null
  roles: RoleOption[]
  self: boolean
  onDone: () => void
  onCancel: () => void
}) {
  const editing = user !== null
  const [lost, setLost] = useState(false)
  const [state, action, running] = useActionState(async (previous: UserFormState, formData: FormData) => {
    setLost(false)
    let result: UserFormState
    try {
      result = await (editing ? updateUser : createUser)(previous, formData)
    } catch {
      setLost(true)
      return previous
    }
    if (result && "ok" in result) onDone()
    return result
  }, null as UserFormState)
  const [starting, startTransition] = useTransition()
  const pending = running || starting

  // Envoi manuel : React ne vide donc pas le formulaire après une erreur.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    startTransition(() => action(data))
  }

  // Après une erreur, on garde ce qui a été saisi (sauf les mots de passe).
  const values = state && "error" in state ? state.values : null
  const username = values?.username ?? user?.username ?? ""
  const phone = values?.phone ?? user?.phone ?? ""
  const initialRoles = values?.roles ?? user?.roles ?? []
  const [picked, setPicked] = useState<string[]>(initialRoles.includes("SUPER_ADMIN") ? ["SUPER_ADMIN"] : initialRoles)
  const superPicked = picked.includes("SUPER_ADMIN")

  // Un super administrateur a tous les droits : choisir ce rôle écarte les autres.
  function toggleRole(code: string, on: boolean) {
    setPicked((current) => {
      if (code === "SUPER_ADMIN") return on ? ["SUPER_ADMIN"] : []
      return on ? [...current.filter((item) => item !== "SUPER_ADMIN"), code] : current.filter((item) => item !== code)
    })
  }
  const status = values?.status ?? (user?.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE")

  return (
    <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
      {user ? <input type="hidden" name="id" value={user.id} /> : null}
      <label className={label}>
        Nom d’utilisateur
        <input
          name="username"
          required={!user || !user.email}
          minLength={3}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="par exemple awa.kone"
          defaultValue={username}
          className={field}
        />
      </label>
      <label className={label}>
        Téléphone
        <input
          name="phone"
          type="tel"
          required={!user || Boolean(user.phone)}
          autoComplete="off"
          inputMode="tel"
          placeholder="90 00 00 00"
          defaultValue={phone}
          className={field}
        />
      </label>

      <fieldset className="flex flex-col gap-2 text-sm" disabled={self}>
        <legend className="mb-1">Rôles</legend>
        <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {roles.map((role) => {
            const covered = superPicked && role.code !== "SUPER_ADMIN"
            return (
              <label key={role.code} className={`flex items-center gap-2 ${covered ? "text-muted" : ""}`}>
                <input
                  type="checkbox"
                  name="role"
                  value={role.code}
                  checked={picked.includes(role.code)}
                  disabled={covered}
                  onChange={(event) => toggleRole(role.code, event.target.checked)}
                />
                {role.name}
              </label>
            )
          })}
        </div>
        {superPicked && !self ? <p className="text-muted">Le super administrateur a tous les droits : aucun autre rôle à ajouter.</p> : null}
        {self ? <p className="text-muted">Vous ne pouvez pas modifier vos propres rôles.</p> : null}
      </fieldset>

      {editing ? (
        <label className={label}>
          Statut
          <select name="status" defaultValue={status} disabled={self} className={field}>
            <option value="ACTIVE">Actif</option>
            <option value="SUSPENDED">Suspendu : connexion refusée</option>
          </select>
        </label>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          {editing ? "Nouveau mot de passe" : "Mot de passe"}
          <PasswordInput
            name="password"
            aria-label={editing ? "Nouveau mot de passe" : "Mot de passe"}
            required={!editing}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            className={field}
          />
        </label>
        <label className={label}>
          Confirmer
          <PasswordInput
            name="confirm"
            aria-label="Confirmer le mot de passe"
            required={!editing}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            className={field}
          />
        </label>
      </div>
      <p className="text-sm text-muted">
        {editing
          ? "Laissez le mot de passe vide pour le conserver. Un nouveau mot de passe ferme les sessions ouvertes."
          : "Le nom d’utilisateur sert à se connecter. Mot de passe : au moins 8 caractères. Transmettez-le par un canal sûr, il ne sera plus affichable."}
      </p>

      {lost ? <SessionLost /> : null}
      {state && "error" in state ? (
        <p role="alert" className="text-sm font-medium text-[#9b2c2c]">
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-11 cursor-pointer rounded-full px-5 text-sm ring-1 ring-ink/15"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={pending}
          className="h-11 cursor-pointer rounded-full bg-[#1e2a4a] px-5 text-sm text-[#f6edd0] disabled:opacity-60"
        >
          {editing ? "Enregistrer" : "Créer le compte"}
        </button>
      </div>
    </form>
  )
}
