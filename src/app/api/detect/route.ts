import { getCurrentUser } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import { consumeUsage } from "@/app/actions/usage";
import { detect } from "@/lib/detector/engine";
import { MAX_CHARS, MIN_WORDS, wordsOf } from "@/lib/detector/shared";

// The neural judge can take a while on long documents.
export const maxDuration = 120;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return json({ error: "Please sign in again." }, 401);

  const { maintenance } = await getSiteSettings();
  if (maintenance.enabled && !user.isAdmin) return json({ error: "JinWriter is under maintenance. Please try again soon." }, 503);

  let text: string;
  try {
    const body = await request.json();
    text = typeof body?.text === "string" ? body.text : "";
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  text = text.replace(/\r\n?/g, "\n");
  if (!text.trim()) return json({ error: "Paste some text to scan." }, 400);
  if (text.length > MAX_CHARS) return json({ error: `That text is too long. Scan up to ${MAX_CHARS.toLocaleString("en-US")} characters at a time.` }, 413);
  if (wordsOf(text).length < MIN_WORDS) return json({ error: `Add a little more text. The detector needs at least ${MIN_WORDS} words.` }, 400);

  // Counts one scan against today's plan limit (and checks the words-per-input cap).
  const usage = await consumeUsage("scan", text);
  if (!usage.ok) return json({ error: usage.message, upgrade: usage.upgrade }, 429);

  try {
    return json({ result: await detect(text, user.id, request.signal) });
  } catch (err) {
    console.error("[detector] Scan failed", err);
    return json({ error: "The scan failed. Please try again in a moment." }, 500);
  }
}
