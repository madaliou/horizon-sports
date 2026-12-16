const field = "rounded-lg border border-line bg-background px-3 text-sm"
const label = "flex flex-col gap-1 text-sm"

export function BilingualField({
  label: title,
  name,
  fr,
  en,
  rows,
  required = false,
}: {
  label: string
  name: string
  fr: string
  en: string
  rows?: number
  required?: boolean
}) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-1 text-sm font-medium">{title}</legend>
      <label className={label}>
        <span className="text-sm tracking-[0.12em] text-[#1e2a4a] uppercase">Français</span>
        {rows ? (
          <textarea name={name} rows={rows} required={required} defaultValue={fr} lang="fr" className={`${field} py-2`} />
        ) : (
          <input name={name} required={required} defaultValue={fr} lang="fr" className={`${field} h-11`} />
        )}
      </label>
      <label className={label}>
        <span className="text-sm tracking-[0.12em] text-[#1e2a4a] uppercase">English</span>
        {rows ? (
          <textarea name={`${name}En`} rows={rows} defaultValue={en} lang="en" placeholder={fr ? "Reprend le français si vide" : undefined} className={`${field} py-2`} />
        ) : (
          <input name={`${name}En`} defaultValue={en} lang="en" placeholder={fr ? "Reprend le français si vide" : undefined} className={`${field} h-11`} />
        )}
      </label>
    </fieldset>
  )
}
