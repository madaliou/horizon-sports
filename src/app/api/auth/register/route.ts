import { assertSameOrigin } from "@/lib/auth/csrf"
import { AppError } from "@/lib/errors"
import { errorResponse, requestMeta, sessionResponse } from "@/modules/auth/http"
import { registerAccount } from "@/modules/auth/service"
import { registerSchema } from "@/modules/auth/validations"

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const parsed = registerSchema.safeParse(await request.json())
    if (!parsed.success) {
      throw new AppError("Les informations envoyées sont incomplètes ou invalides.", 400)
    }
    const session = await registerAccount(parsed.data, requestMeta(request))
    return sessionResponse(session)
  } catch (error) {
    return errorResponse(error, request)
  }
}
