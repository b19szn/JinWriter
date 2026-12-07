import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { BOT_RE, getProgram, REF_COOKIE, visitorId } from "@/lib/affiliate/server";
import { safePath } from "@/lib/affiliate/shared";

// Affiliate links: https://<site>/r/<code>. Records one click per visitor per day, remembers the
// affiliate in a cookie (last click wins), then sends the visitor to the link's page.
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase().slice(0, 40);
  const home = new URL("/", request.url);

  let link: { id: string; affiliate_id: string; destination: string } | undefined;
  try {
    [link] = await db()<{ id: string; affiliate_id: string; destination: string }[]>`
      select l.id, l.affiliate_id, l.destination from affiliate_links l join affiliates a on a.id = l.affiliate_id
      where l.code = ${code} and l.active and a.status = 'active'
    `;
  } catch (err) {
    console.error("[affiliate] Link lookup failed", err);
  }
  if (!link) return NextResponse.redirect(home, 307);

  const target = new URL(safePath(link.destination), request.url);
  // Keep UTM tags and the like, but never let the query change where we redirect.
  request.nextUrl.searchParams.forEach((v, k) => target.searchParams.set(k, v));
  const res = NextResponse.redirect(target, 307);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer-when-downgrade");

  const program = await getProgram();
  if (!program.enabled) return res;

  const ua = request.headers.get("user-agent") ?? "";
  if (!BOT_RE.test(ua) && request.method === "GET") {
    const ip = (request.headers.get("x-forwarded-for")?.split(",")[0] ?? request.headers.get("x-real-ip") ?? "").trim();
    const visitor = visitorId(ip, ua);
    await db()`
      insert into affiliate_clicks (link_id, affiliate_id, visitor)
      select ${link.id}, ${link.affiliate_id}, ${visitor}
      where not exists (
        select 1 from affiliate_clicks where link_id = ${link.id} and visitor = ${visitor} and created_at > now() - interval '24 hours'
      )
    `.catch((err) => console.error("[affiliate] Could not record click", err));
  }

  res.cookies.set(REF_COOKIE, link.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    path: "/",
    maxAge: program.cookieDays * 24 * 60 * 60,
  });
  return res;
}
