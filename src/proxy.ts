import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "jw_session";
const SIGNED_IN_HINT = "jw_in";

// Fast, optimistic first check: no session cookie on a protected path → go to sign-in
// (remembering where the visitor was headed). The real check, against the database,
// runs in every protected page via requireUser()/requireAdmin() in src/lib/auth/session.ts.
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) {
    const res = NextResponse.next();
    // Sessions created before the hint cookie existed: add it, so the static home page
    // can show the signed-in nav. (UI hint only; pages still verify the real session.)
    if (!request.cookies.has(SIGNED_IN_HINT)) {
      res.cookies.set(SIGNED_IN_HINT, "1", { sameSite: "lax", path: "/", maxAge: 30 * 24 * 60 * 60, secure: request.nextUrl.protocol === "https:" });
    }
    return res;
  }

  const url = request.nextUrl.clone();
  url.pathname = "/sign-in";
  url.search = "";
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/affiliate/:path*"],
};
