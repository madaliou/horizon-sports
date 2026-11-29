import "server-only"

import { AppError } from "@/lib/errors"
import { getEnv } from "@/lib/env"

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin")
  const expected = new URL(getEnv().APP_URL).origin
  if (origin !== expected) {
    throw new AppError("Origine de la requête refusée.", 403)
  }
}
