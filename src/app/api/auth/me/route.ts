import { NextResponse } from "next/server"

import { AppError } from "@/lib/errors"
import { getAuthContext, isStaff } from "@/lib/auth/session"
import { errorResponse } from "@/modules/auth/http"

export async function GET(request: Request) {
  try {
    const auth = await getAuthContext()
    if (!auth) throw new AppError("Authentification requise.", 401)
    return NextResponse.json({
      user: {
        id: auth.id,
        email: auth.email,
        roles: auth.roles,
        permissions: [...auth.permissions],
        staff: isStaff(auth),
      },
    })
  } catch (error) {
    return errorResponse(error, request)
  }
}
