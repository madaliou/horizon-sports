"use client"

import Link from "next/link"
import { useActionState, useState } from "react"

import { cancelClass, dangerClass, SiteDialog } from "@/components/site-dialog"
import { formatXof } from "@/lib/money"
import type { FormState } from "@/modules/facilities/actions"
import {
  deleteMenuItem,
  deleteMenuSection,
  moveMenuItem,
  moveMenuSection,
  saveMenuItem,
  saveMenuSection,
} from "@/modules/menu/actions"
import type { AdminMenuItem, AdminMenuSection } from "@/modules/menu/types"

const fieldClass =
  "w-full rounded-2xl bg-[#fffdf8] px-4 text-base text-[#1e2a4a] shadow-[inset_0_0_0_1px_#e4dccf] outline-none transition focus:shadow-[inset_0_0_0_1px_#c9a44a]"
const primaryButton = "h-11 cursor-pointer rounded-full bg-[#1e2a4a] px-5 text-base text-[#f6edd0] disabled:opacity-60"
const ghostButton =
  "inline-flex h-9 cursor-pointer items-center rounded-full bg-[#f6f1e7] px-3 text-sm text-[#1e2a4a] disabled:cursor-default disabled:opacity-35"
const panelClass = "rounded-3xl bg-[#fbf6e4] p-5 ring-1 ring-[#eadfb4]"

type Composer = "family" | "sides" | "group" | null

export function MenuDesk({
  part,
  sections,
  houses,
}: {
  part: "RESTAURANT" | "BAR"
  sections: AdminMenuSection[]
  houses: { id: string; title: string }[]
}) {
  const hasSides = sections.some((section) => section.block === "SIDES")
  const [composer, setComposer] = useState<Composer>(null)
  return (
    <div className="flex w-full flex-col gap-8">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <PartLink href="/admin/carte" current={part === "RESTAURANT"}>
          Restaurant
        </PartLink>
        <PartLink href="/admin/carte?part=bar" current={part === "BAR"}>
          Bar
        </PartLink>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {part === "RESTAURANT" ? (
            <ComposerButton pressed={composer === "family"} onClick={() => setComposer(composer === "family" ? null : "family")}>
              Ajouter une famille
            </ComposerButton>
          ) : (
            <ComposerButton pressed={composer === "group"} onClick={() => setComposer(composer === "group" ? null : "group")}>
              Ajouter un groupe
            </ComposerButton>
          )}
          {part === "RESTAURANT" && !hasSides ? (
            <button type="button" onClick={() => setComposer(composer === "sides" ? null : "sides")} className={`${ghostButton} h-11 px-4`}>
              Accompagnements
            </button>
          ) : null}
          <Link href="/menu" className="inline-flex h-11 items-center px-2 text-base text-[#1e2a4a] underline decoration-[#c9a44a] underline-offset-4">
            Voir le menu
          </Link>
        </div>
      </div>

      {composer === "family" ? (
        <div className={panelClass}>
          <PanelHeader
            title="Nouvelle famille"
            text="Comme sur le menu public : une photo pour toute la famille, puis les plats en liste."
            onClose={() => setComposer(null)}
          />
          <CreateSectionForm part="RESTAURANT" block="FAMILY" titleLabel="Titre" withCover />
        </div>
      ) : null}
      {composer === "sides" ? (
        <div className={panelClass}>
          <PanelHeader title="Accompagnements" text="Chaque accompagnement a sa photo ronde, comme sur le menu." onClose={() => setComposer(null)} />
          <CreateSectionForm part="RESTAURANT" block="SIDES" titleLabel="Titre" />
        </div>
      ) : null}
      {composer === "group" ? (
        <div className={panelClass}>
          <PanelHeader title="Nouveau groupe" text="Les boissons n’ont pas de photo. Elles se listent sous une maison, comme BB ou SNB." onClose={() => setComposer(null)} />
          <NewDrinkGroupForm houses={houses} />
        </div>
      ) : null}

      <div className="grid items-start gap-6 xl:grid-cols-2">
        {sections.map((section, index) => (
          <SectionCard
            key={section.id}
            section={section}
            first={sections[index - 1]?.block !== section.block}
            last={sections[index + 1]?.block !== section.block}
          />
        ))}
      </div>
    </div>
  )
}

function PanelHeader({ title, text, onClose }: { title: string; text?: string; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="font-display text-2xl text-[#1e2a4a]">{title}</p>
        {text ? <p className="mt-1 text-base text-[#2c3344]">{text}</p> : null}
      </div>
      <button type="button" onClick={onClose} className={`${ghostButton} h-11 px-4 text-base`}>
        Fermer
      </button>
    </div>
  )
}

function ComposerButton({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-expanded={pressed}
      onClick={onClick}
      className={`inline-flex h-11 cursor-pointer items-center rounded-full px-5 text-base ${pressed ? "bg-[#c9a44a] text-[#1e2a4a]" : "bg-[#1e2a4a] text-[#f6edd0]"}`}
    >
      {children}
    </button>
  )
}

function PartLink({ href, current, children }: { href: string; current: boolean; children: string }) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={`inline-flex h-11 items-center rounded-full px-5 text-base ${current ? "bg-[#1e2a4a] text-[#f6edd0]" : "bg-[#fffdf8] text-[#1e2a4a] shadow-[inset_0_0_0_1px_#e4dccf]"}`}
    >
      {children}
    </Link>
  )
}

function SectionCard({ section, first, last }: { section: AdminMenuSection; first: boolean; last: boolean }) {
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const isFamily = section.block === "FAMILY"
  const isSides = section.block === "SIDES"
  const kind = isFamily ? "Famille" : isSides ? "Accompagnements" : section.houseTitleFr || "Bar"
  return (
    <article className="overflow-hidden rounded-[1.75rem] bg-[#fffdf8] shadow-[0_28px_60px_-40px_rgba(30,42,74,0.5)] ring-1 ring-[#1e2a4a]/8">
      <span className="block h-1 bg-[#c9a44a]" />
      {isFamily && section.cover ? (
        <div className="relative mx-3 mt-3 h-52 overflow-hidden rounded-2xl md:h-64">
          <img src={section.cover} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#1e2a4a]/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 px-5 pb-4">
            <h2 className="font-display text-4xl tracking-tight text-white [text-shadow:0_1px_10px_rgb(30_42_74)]">{section.titleFr}</h2>
            {section.textFr ? <p className="mt-2 max-w-sm text-base leading-6 text-white [text-shadow:0_1px_8px_rgb(30_42_74)]">{section.textFr}</p> : null}
          </div>
        </div>
      ) : (
        <header className="px-5 pt-5 md:px-7">
          <p className="text-sm text-[#1e2a4a]">{kind}</p>
          <h2 className="mt-1 font-display text-3xl text-[#1e2a4a]">{section.titleFr}</h2>
          {section.textFr ? <p className="mt-1 text-base text-[#2c3344]">{section.textFr}</p> : null}
        </header>
      )}
      <div className="px-5 py-5 md:px-7">
        <div className="flex flex-wrap items-center gap-2">
          <MoveForm action={moveMenuSection} id={section.id} direction="up" label="Monter" disabled={first} />
          <MoveForm action={moveMenuSection} id={section.id} direction="down" label="Descendre" disabled={last} />
          <button type="button" onClick={() => setEditing((open) => !open)} className={ghostButton} aria-expanded={editing}>
            {editing ? "Fermer" : isFamily ? "Modifier la famille" : "Modifier"}
          </button>
          <ConfirmForm action={deleteMenuSection} id={section.id} confirm={`Retirer « ${section.titleFr} » et tous ses articles du menu ?`} label="Retirer" />
        </div>
        {editing ? (
          <div className={`mt-5 ${panelClass}`}>
            <SectionForm section={section} />
          </div>
        ) : null}
        {isSides ? (
          <ul className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            {section.items.map((item, index) => (
              <ItemRow
                key={item.id}
                item={item}
                sectionId={section.id}
                showPhoto
                first={index === 0}
                last={index === section.items.length - 1}
              />
            ))}
          </ul>
        ) : (
          <ul className="mt-4">
            {section.items.map((item, index) => (
              <ItemRow
                key={item.id}
                item={item}
                sectionId={section.id}
                showPhoto={false}
                first={index === 0}
                last={index === section.items.length - 1}
              />
            ))}
          </ul>
        )}
        <div className="mt-3 border-t border-[#eadfb4] pt-4">
          <button type="button" onClick={() => setAdding((open) => !open)} className={`${ghostButton} h-10 px-4`} aria-expanded={adding}>
            {adding ? "Fermer" : isSides ? "Ajouter un accompagnement" : "Ajouter un article"}
          </button>
          {adding ? (
            <div className={`mt-4 ${panelClass}`}>
              <ItemForm sectionId={section.id} showPhoto={isSides} />
            </div>
          ) : null}
        </div>
      </div>
    </article>
  )
}

function ItemRow({
  item,
  sectionId,
  showPhoto,
  first,
  last,
}: {
  item: AdminMenuItem
  sectionId: string
  showPhoto: boolean
  first: boolean
  last: boolean
}) {
  const [editing, setEditing] = useState(false)
  if (showPhoto) {
    return (
      <li className="flex flex-col items-center text-center">
        {item.image ? <img src={item.image} alt="" className="size-24 rounded-full object-cover ring-2 ring-[#c9a44a] ring-offset-2 ring-offset-[#fffdf8]" /> : null}
        <p className="mt-3 font-display text-lg leading-tight text-[#1e2a4a]">{item.nameFr}</p>
        <p className="mt-1 text-base text-[#1e2a4a] tabular-nums">{formatXof(item.price)} F CFA</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <MoveForm action={moveMenuItem} id={item.id} direction="up" label="Monter" disabled={first} />
          <MoveForm action={moveMenuItem} id={item.id} direction="down" label="Descendre" disabled={last} />
          <button type="button" onClick={() => setEditing((open) => !open)} className={ghostButton} aria-expanded={editing}>
            {editing ? "Fermer" : "Modifier"}
          </button>
          <ConfirmForm action={deleteMenuItem} id={item.id} confirm={`Retirer « ${item.nameFr} » du menu ?`} label="Retirer" />
        </div>
        {editing ? (
          <div className={`mt-4 w-full text-left ${panelClass}`}>
            <ItemForm sectionId={sectionId} item={item} showPhoto />
          </div>
        ) : null}
      </li>
    )
  }
  return (
    <li className="border-b border-[#f0e7d6] py-3 last:border-b-0">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-xl text-[#1e2a4a]">{item.nameFr}</p>
          {item.detailFr ? <p className="mt-0.5 text-base text-[#2c3344]">{item.detailFr}</p> : null}
          <p className="mt-1 text-base text-[#1e2a4a] tabular-nums">{formatXof(item.price)} F CFA</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MoveForm action={moveMenuItem} id={item.id} direction="up" label="Monter" disabled={first} />
          <MoveForm action={moveMenuItem} id={item.id} direction="down" label="Descendre" disabled={last} />
          <button type="button" onClick={() => setEditing((open) => !open)} className={ghostButton} aria-expanded={editing}>
            {editing ? "Fermer" : "Modifier"}
          </button>
          <ConfirmForm action={deleteMenuItem} id={item.id} confirm={`Retirer « ${item.nameFr} » du menu ?`} label="Retirer" />
        </div>
      </div>
      {editing ? (
        <div className={`mt-4 ${panelClass}`}>
          <ItemForm sectionId={sectionId} item={item} showPhoto={false} />
        </div>
      ) : null}
    </li>
  )
}

function ItemForm({ sectionId, item, showPhoto }: { sectionId: string; item?: AdminMenuItem; showPhoto: boolean }) {
  const [state, action, pending] = useActionState(saveMenuItem, null as FormState)
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <input type="hidden" name="sectionId" value={sectionId} />
      <input type="hidden" name="currentImage" value={item?.image ?? ""} />
      <TextField label="Nom" name="name" value={item?.nameFr ?? ""} required />
      <TextField label="Détail" name="detail" value={item?.detailFr ?? ""} />
      <label className="flex w-44 flex-col gap-2 text-base text-[#2c3344]">
        Prix
        <span className="flex items-center gap-2">
          <input name="price" required defaultValue={item ? String(item.price) : ""} inputMode="numeric" autoComplete="off" className={`${fieldClass} h-11 text-right tabular-nums`} />
          <span className="shrink-0 text-[#1e2a4a]">F CFA</span>
        </span>
      </label>
      {showPhoto ? <ImageField name="image" current={item?.image} required={!item} label="Photo" /> : null}
      <SaveBar state={state} pending={pending} />
    </form>
  )
}

function SectionForm({ section }: { section: AdminMenuSection }) {
  const [state, action, pending] = useActionState(saveMenuSection, null as FormState)
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="id" value={section.id} />
      <input type="hidden" name="part" value={section.part} />
      <input type="hidden" name="block" value={section.block} />
      <input type="hidden" name="currentCover" value={section.cover} />
      <TextField label={section.block === "DRINKS" ? "Titre du groupe" : "Titre"} name="title" value={section.titleFr} required />
      <TextField label="Texte" name="text" value={section.textFr} rows={2} />
      {section.block === "FAMILY" ? <ImageField name="cover" current={section.cover} label="Photo de la famille" wide /> : null}
      {section.block === "DRINKS" ? (
        <>
          <TextField label="Maison" name="houseTitle" value={section.houseTitleFr} required />
          <TextField label="Texte de la maison" name="houseText" value={section.houseTextFr} rows={2} />
          <div className="flex flex-wrap gap-2">
            <CheckboxField name="heading" label="Afficher le titre du groupe" defaultChecked={section.heading} />
            <CheckboxField name="split" label="Deux colonnes" defaultChecked={section.split} />
            <CheckboxField name="wide" label="Carte large" defaultChecked={section.wide} />
          </div>
        </>
      ) : null}
      <SaveBar state={state} pending={pending} />
    </form>
  )
}

function NewDrinkGroupForm({ houses }: { houses: { id: string; title: string }[] }) {
  const [houseId, setHouseId] = useState(houses[0]?.id ?? "new")
  const [state, action, pending] = useActionState(saveMenuSection, null as FormState)
  return (
    <form action={action} className="mt-5 flex flex-col gap-5">
      <input type="hidden" name="part" value="BAR" />
      <input type="hidden" name="block" value="DRINKS" />
      <label className="flex max-w-sm flex-col gap-2 text-base text-[#2c3344]">
        Maison
        <select name="house" value={houseId} onChange={(event) => setHouseId(event.target.value)} className={`${fieldClass} h-11`}>
          {houses.map((house) => (
            <option key={house.id} value={house.id}>
              {house.title}
            </option>
          ))}
          <option value="new">Nouvelle maison</option>
        </select>
      </label>
      {houseId === "new" ? (
        <>
          <TextField label="Nom de la maison" name="houseTitle" value="" required />
          <TextField label="Texte de la maison" name="houseText" value="" rows={2} />
          <CheckboxField name="wide" label="Carte large" />
        </>
      ) : null}
      <TextField label="Titre du groupe" name="title" value="" required />
      <TextField label="Texte" name="text" value="" rows={2} />
      <div className="flex flex-wrap gap-2">
        <CheckboxField name="heading" label="Afficher le titre du groupe" defaultChecked />
        <CheckboxField name="split" label="Deux colonnes" />
      </div>
      <SaveBar state={state} pending={pending} label="Ajouter" />
    </form>
  )
}

function CreateSectionForm({
  part,
  block,
  titleLabel,
  withCover = false,
}: {
  part: "RESTAURANT" | "BAR"
  block: "FAMILY" | "SIDES" | "DRINKS"
  titleLabel: string
  withCover?: boolean
}) {
  const [state, action, pending] = useActionState(saveMenuSection, null as FormState)
  return (
    <form action={action} className="mt-5 flex flex-col gap-5">
      <input type="hidden" name="part" value={part} />
      <input type="hidden" name="block" value={block} />
      <TextField label={titleLabel} name="title" value="" required />
      <TextField label="Texte" name="text" value="" rows={2} />
      {withCover ? <ImageField name="cover" required label="Photo de la famille" wide /> : null}
      <SaveBar state={state} pending={pending} label="Ajouter" />
    </form>
  )
}

function TextField({
  label,
  name,
  value,
  rows,
  required = false,
}: {
  label: string
  name: string
  value: string
  rows?: number
  required?: boolean
}) {
  return (
    <label className="flex flex-col gap-2 text-base text-[#1e2a4a]">
      {label}
      {rows ? (
        <textarea name={name} rows={rows} required={required} defaultValue={value} lang="fr" className={`${fieldClass} py-3`} />
      ) : (
        <input name={name} required={required} defaultValue={value} lang="fr" className={`${fieldClass} h-11`} />
      )}
    </label>
  )
}

function ImageField({
  name,
  current,
  required = false,
  label,
  wide = false,
}: {
  name: string
  current?: string
  required?: boolean
  label: string
  wide?: boolean
}) {
  const [fileName, setFileName] = useState("")
  return (
    <div className="flex flex-wrap items-center gap-4">
      {current ? <img src={current} alt="" className={wide ? "h-24 w-40 rounded-2xl object-cover" : "size-16 rounded-full object-cover"} /> : null}
      <label className="inline-flex h-11 cursor-pointer items-center rounded-full bg-[#fffdf8] px-4 text-base text-[#1e2a4a] shadow-[inset_0_0_0_1px_#e4dccf]">
        {fileName || label}
        <input
          name={name}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required={required}
          className="sr-only"
          onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")}
        />
      </label>
    </div>
  )
}

function CheckboxField({ name, label, defaultChecked = false }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#fffdf8] px-4 text-base text-[#1e2a4a] shadow-[inset_0_0_0_1px_#e4dccf]">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="accent-[#1e2a4a]" />
      {label}
    </label>
  )
}

function SaveBar({ state, pending, label = "Enregistrer" }: { state: FormState; pending: boolean; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Enregistrement…" : label}
      </button>
      {state && "error" in state ? (
        <p role="alert" className="text-base text-[#9b2c2c]">
          {state.error}
        </p>
      ) : null}
      {state && "ok" in state ? (
        <p role="status" className="text-base text-[#1e2a4a]">
          Enregistré. C’est en ligne sur le menu.
        </p>
      ) : null}
    </div>
  )
}

function MoveForm({
  action,
  id,
  direction,
  label,
  disabled,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>
  id: string
  direction: "up" | "down"
  label: string
  disabled: boolean
}) {
  const [, formAction, pending] = useActionState(action, null as FormState)
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="direction" value={direction} />
      <button type="submit" disabled={disabled || pending} className={ghostButton}>
        {label}
      </button>
    </form>
  )
}

function ConfirmForm({
  action,
  id,
  confirm,
  label,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>
  id: string
  confirm: string
  label: string
}) {
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(action, null as FormState)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={pending}
        className="inline-flex h-9 cursor-pointer items-center rounded-full px-3 text-sm text-[#9b2c2c] disabled:opacity-40"
      >
        {label}
      </button>
      {open ? (
        <SiteDialog title={label} text={confirm} onClose={() => setOpen(false)} locked={pending}>
          <form action={formAction} className="mt-6 flex flex-col gap-4">
            <input type="hidden" name="id" value={id} />
            {state && "error" in state ? (
              <p role="alert" className="text-base text-[#9b2c2c]">
                {state.error}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setOpen(false)} disabled={pending} className={cancelClass}>
                Annuler
              </button>
              <button type="submit" disabled={pending} className={dangerClass}>
                {pending ? "Retrait…" : label}
              </button>
            </div>
          </form>
        </SiteDialog>
      ) : null}
    </>
  )
}
