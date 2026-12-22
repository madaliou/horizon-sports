"use client"

import { useActionState, useState } from "react"

import { cancelClass, dangerClass, SiteDialog } from "@/components/site-dialog"
import { createSpot, deleteSpot, moveSpot, renewSpotToken, updateSpot } from "@/modules/orders/spot-actions"
import type { FormState } from "@/modules/facilities/actions"

const field = "h-11 rounded-lg border border-line bg-background px-3 text-base"
const saveClass = "h-11 cursor-pointer rounded-full bg-[#3b6ba8] px-5 text-base text-[#fffdf8] disabled:opacity-60"
const ghostClass = "inline-flex h-11 cursor-pointer items-center rounded-full px-4 text-base text-[#1e2a4a] ring-1 ring-[#1e2a4a]/20 transition hover:ring-[#1e2a4a]/40 disabled:cursor-not-allowed disabled:opacity-40"
const iconClass = "grid size-11 cursor-pointer place-items-center rounded-full text-base text-[#1e2a4a] ring-1 ring-[#1e2a4a]/20 transition hover:ring-[#1e2a4a]/40 disabled:cursor-not-allowed disabled:opacity-30"

function FormAlert({ state }: { state: FormState }) {
  if (!state) return null
  if ("error" in state) return <p className="text-base text-[#8a3a2a]">{state.error}</p>
  return <p className="text-base text-[#2f6b45]">Enregistré.</p>
}

export function CreateSpotForm() {
  const [state, action, pending] = useActionState(createSpot, null as FormState)
  return (
    <section className="mb-8 rounded-2xl bg-[#fffdf8] p-5 ring-1 ring-[#1e2a4a]/10">
      <h2 className="font-display text-2xl text-[#1e2a4a]">Ajouter une table</h2>
      <p className="mt-1 text-base text-[#3d4559]">Donnez-lui le nom d’un site touristique du Togo. Son QR code est créé automatiquement.</p>
      <form action={action} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="grid gap-1 text-base text-[#1e2a4a]">
          Nom
          <input name="name" required maxLength={80} placeholder="Cascade de Kpimé" className={field} />
        </label>
        <label className="grid gap-1 text-base text-[#1e2a4a]">
          Nom en anglais
          <input name="nameEn" maxLength={80} placeholder="Facultatif, ex. Kpime Waterfall" className={field} />
        </label>
        <button type="submit" disabled={pending} className={saveClass}>
          {pending ? "Ajout…" : "Ajouter"}
        </button>
      </form>
      <div className="mt-2">
        <FormAlert state={state} />
      </div>
    </section>
  )
}

function RenewQr({ spot }: { spot: { id: string; name: string } }) {
  const [state, action, pending] = useActionState(renewSpotToken, null as FormState)
  const [open, setOpen] = useState(false)
  const [shown, setShown] = useState(state)
  if (state !== shown) {
    setShown(state)
    if (state && "ok" in state) setOpen(false)
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={ghostClass}>
        Nouveau QR code
      </button>
      {open ? (
        <SiteDialog
          title="Nouveau QR code ?"
          text={`L’ancien QR code de « ${spot.name} » ne marchera plus : il faudra imprimer et poser le nouveau sur la table. Utile si le QR code a été photographié ou partagé.`}
          onClose={() => setOpen(false)}
          locked={pending}
        >
          <form action={action} className="mt-6 flex flex-col gap-4">
            <input type="hidden" name="id" value={spot.id} />
            {state && "error" in state ? (
              <p role="alert" className="text-base text-[#9b2c2c]">
                {state.error}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)} disabled={pending} className={cancelClass}>
                Garder l’actuel
              </button>
              <button type="submit" disabled={pending} className={dangerClass}>
                {pending ? "Création…" : "Créer un nouveau QR code"}
              </button>
            </div>
          </form>
        </SiteDialog>
      ) : null}
    </>
  )
}

function DeleteSpot({ spot }: { spot: { id: string; name: string } }) {
  const [state, action, pending] = useActionState(deleteSpot, null as FormState)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${ghostClass} text-[#8a3a2a] ring-[#8a3a2a]/30 hover:ring-[#8a3a2a]/60`}>
        Supprimer
      </button>
      {open ? (
        <SiteDialog
          title="Supprimer la table ?"
          text={`« ${spot.name} » disparaîtra de la liste et son QR code ne marchera plus. Pour la retirer seulement un temps, décochez plutôt « Visible ».`}
          onClose={() => setOpen(false)}
          locked={pending}
        >
          <form action={action} className="mt-6 flex flex-col gap-4">
            <input type="hidden" name="id" value={spot.id} />
            {state && "error" in state ? (
              <p role="alert" className="text-base text-[#9b2c2c]">
                {state.error}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)} disabled={pending} className={cancelClass}>
                Garder la table
              </button>
              <button type="submit" disabled={pending} className={dangerClass}>
                {pending ? "Suppression…" : "Oui, supprimer"}
              </button>
            </div>
          </form>
        </SiteDialog>
      ) : null}
    </>
  )
}

export function SpotRow({
  spot,
  qr,
  position,
  first,
  last,
}: {
  spot: { id: string; name: string; nameEn: string; active: boolean }
  qr: { url: string; svg: string }
  position: number
  first: boolean
  last: boolean
}) {
  const [saveState, saveAction, saving] = useActionState(updateSpot, null as FormState)
  const [moveState, moveAction, moving] = useActionState(moveSpot, null as FormState)
  const [editing, setEditing] = useState(false)
  const [shown, setShown] = useState(saveState)
  if (saveState !== shown) {
    setShown(saveState)
    if (saveState && "ok" in saveState) setEditing(false)
  }

  return (
    <li
      className={`flex flex-col rounded-2xl border-l-4 bg-[#fffdf8] p-5 ring-1 ring-[#1e2a4a]/10 ${spot.active ? "border-[#c9a44a]" : "border-[#1e2a4a]/15"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#3d4559] tabular-nums">Table {position}</p>
          <h3 className="font-display text-2xl leading-tight tracking-tight text-[#1e2a4a]">{spot.name}</h3>
          {spot.nameEn && spot.nameEn !== spot.name ? <p className="text-base text-[#3d4559]">En anglais : {spot.nameEn}</p> : null}
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${spot.active ? "bg-[#e3f0e6] text-[#2f6b45]" : "bg-[#1e2a4a]/8 text-[#5c6478]"}`}
        >
          {spot.active ? "Visible" : "Masquée"}
        </span>
      </div>

      {editing ? (
        <form action={saveAction} className="mt-4 grid gap-3">
          <input type="hidden" name="id" value={spot.id} />
          <label className="grid gap-1 text-base text-[#1e2a4a]">
            Nom
            <input name="name" required maxLength={80} defaultValue={spot.name} className={field} />
          </label>
          <label className="grid gap-1 text-base text-[#1e2a4a]">
            Nom en anglais
            <input name="nameEn" maxLength={80} defaultValue={spot.nameEn} className={field} />
          </label>
          <label className="flex items-center gap-2 text-base text-[#1e2a4a]">
            <input type="checkbox" name="active" defaultChecked={spot.active} className="size-4" />
            Visible : les clients peuvent commander depuis cette table
          </label>
          <FormAlert state={saveState} />
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} disabled={saving} className={ghostClass}>
              Annuler
            </button>
            <button type="submit" disabled={saving} className={saveClass}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </form>
      ) : spot.active ? (
        <div className="mt-4 flex items-center gap-4">
          <div
            className="w-28 shrink-0 rounded-xl bg-white p-1.5 ring-1 ring-[#1e2a4a]/10 [&_svg]:h-auto [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: qr.svg }}
          />
          <div className="grid min-w-0 gap-3 text-base text-[#2c3344]">
            <p>À poser sur la table : le client le scanne pour commander sur place.</p>
            <div className="flex flex-wrap gap-2">
              <a href={`/admin/tables/qr?table=${encodeURIComponent(spot.id)}`} target="_blank" rel="noreferrer" className={ghostClass}>
                Imprimer
              </a>
              <a href={qr.url} target="_blank" rel="noreferrer" className={ghostClass}>
                Tester le lien
              </a>
              <RenewQr spot={spot} />
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-[#f6f1e7] px-4 py-3 text-base text-[#3d4559]">
          Table masquée : elle n’apparaît plus et son QR code ne permet pas de commander.
        </p>
      )}

      <div className="flex-1" />
      {editing ? null : (
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#1e2a4a]/10 pt-4">
          <button type="button" onClick={() => setEditing(true)} className={ghostClass}>
            Modifier
          </button>
          <form action={moveAction}>
            <input type="hidden" name="id" value={spot.id} />
            <input type="hidden" name="direction" value="up" />
            <button type="submit" disabled={moving || first} className={iconClass} aria-label={`Monter ${spot.name}`} title="Monter">
              ↑
            </button>
          </form>
          <form action={moveAction}>
            <input type="hidden" name="id" value={spot.id} />
            <input type="hidden" name="direction" value="down" />
            <button type="submit" disabled={moving || last} className={iconClass} aria-label={`Descendre ${spot.name}`} title="Descendre">
              ↓
            </button>
          </form>
          <span className="ml-auto">
            <DeleteSpot spot={spot} />
          </span>
          {moveState && "error" in moveState ? <FormAlert state={moveState} /> : null}
        </div>
      )}
    </li>
  )
}
