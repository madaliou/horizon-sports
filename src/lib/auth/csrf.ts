import "server-only"

import { AppError } from "@/lib/errors"
import { appOrigin } from "@/lib/env"

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin")
  const expected = appOrigin()
  if (origin !== expected) {
    throw new AppError("Origine de la requête refusée.", 403)
  }
}
