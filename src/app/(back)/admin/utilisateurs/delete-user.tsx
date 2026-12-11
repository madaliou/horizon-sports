"use client"

import { useActionState, useState } from "react"

import { deleteUser, type DeleteState } from "@/modules/users/actions"

import { SessionLost } from "./session-lost"
import type { UserRow } from "./users-table"

export function DeleteUser({
  user,
  onDone,
  onCancel,
}: {
  user: UserRow
  onDone: () => void
  onCancel: () => void
}) {
  const [lost, setLost] = useState(false)
  const [state, action, pending] = useActionState(async (previous: DeleteState, formData: FormData) => {
    setLost(false)
    let result: DeleteState
    try {
      result = await deleteUser(previous, formData)
    } catch {
      setLost(true)
      return previous
    }
    if (result && "ok" in result) onDone()
    return result
  }, null as DeleteState)

  const name = user.username ?? user.email ?? "ce compte"
  return (
    <form action={action} className="mt-4 flex flex-col gap-4">
      <input type="hidden" name="id" value={user.id} />
      <p className="text-sm">
        Supprimer <strong>{name}</strong> ? Il ne pourra plus se connecter et ses sessions seront fermées. Son historique
        (réservations, encaissements, journal) est conservé.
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
          className="h-11 cursor-pointer rounded-full bg-[#9b2c2c] px-5 text-sm text-white disabled:opacity-60"
        >
          Supprimer
        </button>
      </div>
    </form>
  )
}
