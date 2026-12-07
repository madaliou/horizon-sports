import Link from "next/link"

import { localePath, type Locale } from "@/i18n/config"
import { facilityAction } from "@/modules/facilities/public"

export type PlaceCardData = {
  id: string
  code: string
  slug: string
  name: string
  description: string | null
  categoryName: string
  bookingMode: "EXCLUSIVE" | "NONE"
  images: { src: string; alt: string }[]
}

const TONE: Record<string, string> = {
  GYM: "#1f4d3a",
  POOL: "#1a3a42",
  FOOTBALL_LARGE: "#234536",
  FOOTBALL_SMALL: "#2a4638",
  TENNIS: "#3c4032",
  BASKETBALL: "#3a2e24",
  RESTAURANT: "#4a3228",
}

export function PlaceFrame({
  name,
  code,
  image,
  index,
  className,
}: {
  name: string
  code: string
  image?: { src: string; alt: string }
  index?: number
  className?: string
}) {
  const label = index ? String(index).padStart(2, "0") : null
  return (
    <div className={`relative overflow-hidden bg-ink ${className ?? "aspect-[3/2]"}`}>
      {image ? (
        // Photo enregistrée par l'administration, à son URL.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image.src}
          alt={image.alt || name}
          className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: TONE[code] ?? "#1f4d3a",
            backgroundImage:
              "radial-gradient(120% 90% at 15% 0%, rgba(246,241,231,0.16), transparent 58%)",
          }}
        >
          <div className="absolute inset-3 rounded-xl border border-background/20" />
        </div>
      )}
      {label ? (
        <span className="absolute top-4 left-4 rounded-full bg-ink/45 px-2.5 py-1 text-[11px] tracking-[0.18em] text-background backdrop-blur-[2px]">
          {label}
        </span>
      ) : null}
    </div>
  )
}

export function PlaceCard({
  place,
  lang,
  index,
  mediaClassName = "aspect-[3/2]",
  compact = false,
  titleAs = "h3",
  balanced = false,
}: {
  place: PlaceCardData
  lang: Locale
  index: number
  mediaClassName?: string
  compact?: boolean
  titleAs?: "h2" | "h3"
  balanced?: boolean
}) {
  const pageHref = place.code === "RESTAURANT" ? localePath(lang, "/menu") : localePath(lang, `/installations/${place.slug}`)
  const action = facilityAction(place, lang)
  const extra = action.href !== pageHref
  const titleClass = `font-display text-[1.7rem] leading-none tracking-tight${balanced ? " md:min-h-[2.15em]" : ""}`

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-surface ring-1 ring-ink/10 transition duration-500 hover:shadow-[0_28px_60px_-36px_rgba(28,25,21,0.55)]">
      <Link href={pageHref} aria-label={place.name} className="flex flex-1 flex-col">
        <PlaceFrame
          name={place.name}
          code={place.code}
          image={place.images[0]}
          index={index}
          className={mediaClassName}
        />
        <div className="flex flex-1 flex-col gap-2 p-5">
          <p className="text-[11px] tracking-[0.18em] text-muted uppercase">{place.categoryName}</p>
          {titleAs === "h2" ? (
            <h2 className={titleClass}>{place.name}</h2>
          ) : (
            <h3 className={titleClass}>{place.name}</h3>
          )}
          {!compact && place.description ? (
            <p className="line-clamp-3 text-sm leading-6 text-muted md:min-h-[4.5rem]">{place.description}</p>
          ) : null}
        </div>
      </Link>
      {extra ? (
        <div className="px-5 pb-5">
          <Link
            href={action.href}
            className="inline-flex rounded-full border border-line px-3 py-1.5 text-sm transition hover:border-accent hover:text-accent"
          >
            {action.label}
          </Link>
        </div>
      ) : null}
    </article>
  )
}
