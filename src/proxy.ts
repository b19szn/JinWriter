import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "jw_session";

// Fast, optimistic first check: no session cookie on a protected path → go to sign-in
// (remembering where the visitor was headed). The real check, against the database,
// runs in every protected page via requireUser()/requireAdmin() in src/lib/auth/session.ts.
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/sign-in";
  url.search = "";
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
