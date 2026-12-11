import { getCurrentUser } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import { consumeUsage } from "@/app/actions/usage";
import { humanize, HumanizerUnavailable } from "@/lib/humanizer/engine";
import { getHumanizerConfig } from "@/lib/humanizer/config";
import { getEntitlement } from "@/lib/billing/entitlements";
import { DEFAULT_LEVEL, HUMANIZE_MAX_CHARS, HUMANIZE_MIN_WORDS, isLevel, isMode, type HumanizeStreamLine } from "@/lib/humanizer/shared";
import { wordsOf } from "@/lib/detector/shared";

// Long documents are rewritten in several chunks.
export const maxDuration = 300;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return json({ error: "Please sign in again." }, 401);

  const { maintenance } = await getSiteSettings();
  if (maintenance.enabled && !user.isAdmin) return json({ error: "JinWriter is under maintenance. Please try again soon." }, 503);

  let body: { text?: unknown; mode?: unknown; level?: unknown; model?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const text = typeof body.text === "string" ? body.text : "";
  const mode = isMode(body.mode) ? body.mode : "general";
  const level = isLevel(body.level) ? body.level : DEFAULT_LEVEL;
  if (!text.trim()) return json({ error: "Paste some text to humanize." }, 400);
  if (text.length > HUMANIZE_MAX_CHARS) return json({ error: `That text is too long. Humanize up to ${HUMANIZE_MAX_CHARS.toLocaleString("en-US")} characters at a time.` }, 413);
  if (wordsOf(text).length < HUMANIZE_MIN_WORDS) return json({ error: `Add a little more text. The humanizer needs at least ${HUMANIZE_MIN_WORDS} words.` }, 400);

  // The humanizer model the user picked; paid-only models need a paid plan.
  const [config, ent] = await Promise.all([getHumanizerConfig(), getEntitlement(user.id)]);
  const enabled = config.models.filter((m) => m.enabled);
  const choice = enabled.find((m) => m.id === body.model) ?? enabled.find((m) => !m.paidOnly || ent.paid);
  if (!choice) return json({ error: "The humanizer isn't set up yet. Please contact support." }, 503);
  if (choice.paidOnly && !ent.paid) return json({ error: `${choice.name} is available on paid plans.`, upgrade: true }, 403);

  // Counts one humanization against today's plan limit (and checks the words-per-input cap).
  const usage = await consumeUsage("humanize", text);
  if (!usage.ok) return json({ error: usage.message, upgrade: usage.upgrade }, 429);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: HumanizeStreamLine) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
        } catch {}
      };
      try {
        const r = await humanize(text, mode, level, { model: choice.model, label: choice.name, thorough: choice.thorough }, user.id, (done, total) => send({ t: "progress", done, total }), request.signal);
        send({ t: "done", ...r });
      } catch (err) {
        if (!request.signal.aborted) {
          console.error("[humanizer] Failed:", err);
          send({
            t: "error",
            v: err instanceof HumanizerUnavailable
              ? "The humanizer isn't set up yet. Please contact support."
              : "The humanizer is temporarily unavailable. Please try again in a moment.",
          });
        }
      } finally {
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
