import { PlaceCard } from "@/components/public/place-card"
import { getLocale } from "@/i18n/server"
import { listPublicFacilities } from "@/modules/facilities/public"

export async function FacilityCatalog() {
  const lang = await getLocale()
  const facilities = await listPublicFacilities(lang)
  return (
    <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      {facilities.map((facility, index) => (
        <li key={facility.id} className={index === facilities.length - 1 ? "sm:col-span-2" : undefined}>
          <PlaceCard
            place={facility}
            lang={lang}
            index={index + 1}
            titleAs="h2"
            mediaClassName={index === facilities.length - 1 ? "aspect-[3/2] sm:h-80" : "aspect-[3/2]"}
          />
        </li>
      ))}
    </ul>
  )
}
