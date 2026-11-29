import { REFRESH_COOKIE } from "@/lib/auth/constants"
import { assertSameOrigin } from "@/lib/auth/csrf"
import { clearSessionResponse, errorResponse, readCookie } from "@/modules/auth/http"
import { revokeSession } from "@/modules/auth/service"

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const token = readCookie(request.headers.get("cookie"), REFRESH_COOKIE)
    await revokeSession(token)
    return clearSessionResponse()
  } catch (error) {
    return errorResponse(error, request)
  }
}
