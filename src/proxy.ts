import { NextResponse, type NextRequest } from "next/server"

// Pre-launch gate: while WAITLIST_ONLY_MODE is not explicitly "false", only
// the waitlist landing page ("/") and API routes are reachable — everything
// else redirects home. Controlled by env var (not branch-specific code) so
// this same file works unchanged on both the live waitlist branch and the
// in-progress product branch: set WAITLIST_ONLY_MODE=true for the
// production deployment, and false (or unset) for previews/local dev where
// the full app should be browsable.
//
// The previous auth-gating proxy logic (protecting /dashboard, /profile,
// etc. behind login) is preserved in git history for when this gate is
// retired.
const WAITLIST_ONLY_MODE = process.env.WAITLIST_ONLY_MODE !== "false"

export async function proxy(request: NextRequest) {
  if (!WAITLIST_ONLY_MODE) {
    return NextResponse.next()
  }

  const { pathname } = request.nextUrl

  if (pathname === "/" || pathname.startsWith("/api/")) {
    return NextResponse.next()
  }

  return NextResponse.redirect(new URL("/", request.url))
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
