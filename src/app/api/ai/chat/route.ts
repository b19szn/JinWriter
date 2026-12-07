import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getEntitlement } from "@/lib/billing/entitlements";
import { getSiteSettings } from "@/lib/settings";
import { consumeUsage } from "@/app/actions/usage";
import { buildSystemPrompt, createRedactor, modelExtra, providerConn, resolveModel } from "@/lib/ai/models";
import { streamChat, ProviderError } from "@/lib/ai/providers";
import type { ChatStreamLine, ChatTurn } from "@/lib/ai/shared";

// Long answers can take a while to stream.
export const maxDuration = 300;

const MAX_TURNS = 40;
const MAX_TURN_CHARS = 40_000;
const MAX_TOTAL_CHARS = 150_000;

const json = (body: unknown, status: number) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Keeps only well-formed user/assistant turns, newest last, within size limits. */
function cleanHistory(raw: unknown): ChatTurn[] | null {
  if (!Array.isArray(raw)) return null;
  const turns: ChatTurn[] = [];
  for (const m of raw.slice(-MAX_TURNS)) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.slice(0, MAX_TURN_CHARS);
    if (!content.trim()) continue;
    // Merge consecutive same-role turns so every provider accepts the history.
    const last = turns[turns.length - 1];
    if (last && last.role === m.role) last.content += `\n\n${content}`;
    else turns.push({ role: m.role, content });
  }
  let total = turns.reduce((n, t) => n + t.content.length, 0);
  while (turns.length > 1 && total > MAX_TOTAL_CHARS) total -= turns.shift()!.content.length;
  while (turns.length && turns[0].role !== "user") turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== "user") return null;
  return turns;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return json({ error: "Please sign in again." }, 401);

  const { maintenance } = await getSiteSettings();
  if (maintenance.enabled && !user.isAdmin) return json({ error: "JinWriter is under maintenance. Please try again soon." }, 503);

  let body: { model?: unknown; messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const turns = cleanHistory(body.messages);
  if (!turns) return json({ error: "Bad request." }, 400);

  const { plan } = await getEntitlement(user.id);
  const resolved = typeof body.model === "string" ? await resolveModel(body.model, plan.id) : null;
  if (!resolved) return json({ error: "That model isn't available on your plan. Pick another one." }, 404);
  const { model, provider } = resolved;

  // Counts one message against today's plan limit and checks the words-per-input cap.
  const usage = await consumeUsage("write", turns[turns.length - 1].content);
  if (!usage.ok) return json({ error: usage.message, upgrade: usage.upgrade }, 429);

  const started = Date.now();
  const conn = providerConn(provider);
  const redactor = createRedactor(model.upstream_model, model.display_name);
  const tokens: { input?: number; output?: number } = {};
  const encoder = new TextEncoder();

  const log = (status: "ok" | "error" | "aborted", error?: string) =>
    db()`
      insert into ai_requests (user_id, model_id, model_name, status, input_tokens, output_tokens, duration_ms, error)
      values (${user.id}, ${model.id}, ${model.display_name}, ${status}, ${tokens.input ?? null}, ${tokens.output ?? null},
              ${Date.now() - started}, ${error?.slice(0, 500) ?? null})
    `.catch((err) => console.error("[ai] Could not log request", err));

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: ChatStreamLine) => controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      let wrote = false;
      let refused = false;
      try {
        if (!conn.apiKey && provider.kind !== "openai_compatible") throw new ProviderError("No API key saved for this provider.");
        const events = streamChat(conn, {
          model: model.upstream_model,
          system: buildSystemPrompt(model),
          messages: turns,
          maxTokens: model.max_output_tokens,
          temperature: model.temperature,
          extra: modelExtra(model),
          signal: request.signal,
        });
        for await (const ev of events) {
          if (ev.type === "text") {
            const out = redactor.push(ev.text);
            if (out) {
              send({ t: "text", v: out });
              wrote = true;
            }
          } else if (ev.type === "usage") {
            if (ev.input !== undefined) tokens.input = ev.input;
            if (ev.output !== undefined) tokens.output = ev.output;
          } else if (ev.type === "refusal") {
            refused = true;
          }
        }
        const rest = redactor.flush();
        if (rest) {
          send({ t: "text", v: rest });
          wrote = true;
        }
        if (!wrote) {
          send({ t: "text", v: refused ? "Sorry, I can't help with that request." : "Sorry, I couldn't come up with a reply. Please try rephrasing." });
        }
        send({ t: "done" });
        await log("ok");
      } catch (err) {
        if (request.signal.aborted) {
          await log("aborted");
        } else {
          // The real cause (which may name the provider) stays in the admin log; customers get a neutral message.
          const detail = err instanceof Error ? err.message : String(err);
          console.error(`[ai] ${model.display_name} failed:`, detail);
          await log("error", detail);
          try {
            send({ t: "error", v: `${model.display_name} is temporarily unavailable. Please try again in a moment.` });
          } catch {}
        }
      } finally {
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
