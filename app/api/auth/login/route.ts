import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"

const COOKIE_NAME = "recall-auth"
const COOKIE_OPTIONS = "Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000" // 30 days

/**
 * Constant-time string comparison to avoid timing attacks.
 */
function secureCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let result = 0
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return result === 0
}

export async function POST(request: NextRequest) {
  const password = process.env.ADMIN_PASSWORD
  const token = process.env.ADMIN_ACCESS_TOKEN

  if (!password || !token) {
    return NextResponse.json(
      { error: "Auth not configured" },
      { status: 500 }
    )
  }

  let body: { password?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    )
  }

  const submitted = typeof body.password === "string" ? body.password : ""

  if (!secureCompare(submitted, password)) {
    return NextResponse.json(
      { error: "Invalid password" },
      { status: 401 }
    )
  }

  const cookieStore = await cookies()
  const isProduction = process.env.NODE_ENV === "production"
  cookieStore.set(COOKIE_NAME, token, {
    path: "/",
    httpOnly: true,
    sameSite: "strict",
    secure: isProduction,
    maxAge: 60 * 60 * 24 * 30, // 30 days
  })

  return NextResponse.redirect(new URL("/", request.url), 302)
}
