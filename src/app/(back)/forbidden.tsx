import Link from "next/link"

export default function ForbiddenPage() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center gap-4 px-6 py-16">
      <h1 className="font-display text-4xl">Accès refusé</h1>
      <p className="text-muted">Ce compte n’a pas le droit d’ouvrir cette page.</p>
      <Link href="/compte" className="text-sm underline decoration-line underline-offset-4">
        Retour au compte
      </Link>
    </main>
  )
}
