import { NextRequest, NextResponse } from "next/server"

const COOKIE_NAME = "recall-auth"

export const config = {
  matcher: [
    // Run on all paths except static assets; we allow /login and /api/auth inside the handler.
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  // Always allow login page and auth API (avoid redirect loops; handles /login and /login/).
  if (pathname.startsWith("/login") || pathname.startsWith("/api/auth")) {
    return NextResponse.next()
  }

  const token = process.env.ADMIN_ACCESS_TOKEN

  // If auth is not configured, allow all requests (e.g. local dev without .env.local).
  if (!token) {
    return NextResponse.next()
  }

  const cookie = request.cookies.get(COOKIE_NAME)?.value
  if (cookie === token) {
    return NextResponse.next()
  }

  const loginUrl = new URL("/login", request.url)
  return NextResponse.redirect(loginUrl)
}
