import { REFRESH_COOKIE } from "@/lib/auth/constants"
import { assertSameOrigin } from "@/lib/auth/csrf"
import { AppError } from "@/lib/errors"
import { errorResponse, readCookie, requestMeta, sessionResponse } from "@/modules/auth/http"
import { rotateSession } from "@/modules/auth/service"

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const token = readCookie(request.headers.get("cookie"), REFRESH_COOKIE)
    if (!token) throw new AppError("Session expirée.", 401)
    const session = await rotateSession(token, requestMeta(request))
    return sessionResponse(session)
  } catch (error) {
    return errorResponse(error, request)
  }
}
