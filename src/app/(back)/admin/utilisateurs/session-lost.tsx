"use client"

import { usePathname } from "next/navigation"

// Affiché quand la session a expiré pendant qu'un formulaire était ouvert : le serveur répond alors
// par la page de connexion et l'action ne peut pas aboutir.
export function SessionLost() {
  const pathname = usePathname()
  return (
    <p role="alert" className="text-sm font-medium text-[#9b2c2c]">
      Votre session a expiré, l’action n’a pas été enregistrée.{" "}
      <a href={`/connexion?next=${encodeURIComponent(pathname)}`} className="underline underline-offset-4">
        Se reconnecter
      </a>
    </p>
  )
}
