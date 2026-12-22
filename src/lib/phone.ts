export type PhoneCountry = {
  iso: string
  dial: string
  fr: string
  en: string
  nationalLength?: number
}

/** Togo en premier : c’est le pays du complexe. */
export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso: "tg", dial: "228", fr: "Togo", en: "Togo", nationalLength: 8 },
  { iso: "bj", dial: "229", fr: "Bénin", en: "Benin" },
  { iso: "gh", dial: "233", fr: "Ghana", en: "Ghana" },
  { iso: "ci", dial: "225", fr: "Côte d’Ivoire", en: "Côte d’Ivoire" },
  { iso: "bf", dial: "226", fr: "Burkina Faso", en: "Burkina Faso" },
  { iso: "ne", dial: "227", fr: "Niger", en: "Niger" },
  { iso: "ml", dial: "223", fr: "Mali", en: "Mali" },
  { iso: "sn", dial: "221", fr: "Sénégal", en: "Senegal" },
  { iso: "ng", dial: "234", fr: "Nigeria", en: "Nigeria" },
  { iso: "cm", dial: "237", fr: "Cameroun", en: "Cameroon" },
  { iso: "ga", dial: "241", fr: "Gabon", en: "Gabon" },
  { iso: "cg", dial: "242", fr: "Congo", en: "Congo" },
  { iso: "cd", dial: "243", fr: "RD Congo", en: "DR Congo" },
  { iso: "ma", dial: "212", fr: "Maroc", en: "Morocco" },
  { iso: "fr", dial: "33", fr: "France", en: "France" },
  { iso: "be", dial: "32", fr: "Belgique", en: "Belgium" },
  { iso: "ch", dial: "41", fr: "Suisse", en: "Switzerland" },
  { iso: "ca", dial: "1", fr: "Canada", en: "Canada" },
  { iso: "us", dial: "1", fr: "États-Unis", en: "United States" },
  { iso: "gb", dial: "44", fr: "Royaume-Uni", en: "United Kingdom" },
  { iso: "de", dial: "49", fr: "Allemagne", en: "Germany" },
  { iso: "cn", dial: "86", fr: "Chine", en: "China" },
]

export function flagEmoji(iso: string) {
  return iso
    .toUpperCase()
    .replace(/./g, (letter) => String.fromCodePoint(127397 + letter.charCodeAt(0)))
}

export function countryByIso(iso: string) {
  return PHONE_COUNTRIES.find((country) => country.iso === iso) ?? PHONE_COUNTRIES[0]
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "")
}

export function nationalDigits(iso: string, national: string) {
  const country = countryByIso(iso)
  let local = digitsOnly(national).replace(/^0+/, "")
  if (local.startsWith(country.dial) && local.length - country.dial.length >= (country.nationalLength ?? 6)) {
    local = local.slice(country.dial.length)
  }
  return local
}

export function toE164(iso: string, national: string) {
  const country = countryByIso(iso)
  return `+${country.dial}${nationalDigits(iso, national)}`
}

export function parsePhone(value: string, iso?: string) {
  const raw = value.trim()
  const digits = digitsOnly(raw)
  if (!digits) return null
  const international = raw.startsWith("+") || digits.length > 8
  const selected = iso ? PHONE_COUNTRIES.find((country) => country.iso === iso) : null
  const countries = [...PHONE_COUNTRIES].sort((a, b) => b.dial.length - a.dial.length)
  const match = selected && digits.startsWith(selected.dial)
    ? selected
    : international
      ? countries.find((country) => digits.startsWith(country.dial) && digits.length > country.dial.length)
      : countryByIso("tg")
  if (!match) return null
  const national = digits.startsWith(match.dial) && (international || Boolean(selected)) ? digits.slice(match.dial.length) : digits
  if (match.nationalLength && national.length !== match.nationalLength) return null
  if (!match.nationalLength && (national.length < 6 || national.length > 12)) return null
  const e164 = `+${match.dial}${national}`
  if (!/^\+\d{8,15}$/.test(e164)) return null
  return { e164, iso: match.iso, national, dial: match.dial }
}

/** Retrouve aussi les anciens numéros enregistrés sans indicatif. */
export function phoneLookupKeys(e164: string) {
  const parsed = parsePhone(e164)
  if (!parsed) return [e164]
  const keys = new Set([parsed.e164, parsed.national, `${parsed.dial}${parsed.national}`])
  return [...keys]
}
