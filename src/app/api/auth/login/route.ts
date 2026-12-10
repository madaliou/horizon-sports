import { assertSameOrigin } from "@/lib/auth/csrf"
import { AppError } from "@/lib/errors"
import { errorResponse, requestMeta, sessionResponse } from "@/modules/auth/http"
import { loginAccount } from "@/modules/auth/service"
import { loginSchema } from "@/modules/auth/validations"

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as { identifier?: unknown; email?: unknown; password?: unknown } | null
    // « email » reste accepté pour les clients existants (Postman, scripts).
    const parsed = loginSchema.safeParse({ identifier: body?.identifier ?? body?.email, password: body?.password })
    if (!parsed.success) {
      throw new AppError("Les informations envoyées sont incomplètes ou invalides.", 400)
    }
    const session = await loginAccount(parsed.data, requestMeta(request))
    return sessionResponse(session)
  } catch (error) {
    return errorResponse(error, request)
  }
}
