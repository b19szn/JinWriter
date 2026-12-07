import "server-only";
import { PROVIDER_META, type ChatTurn, type ProviderKind } from "./shared";

// Talks to each AI provider over plain HTTP, so any of them can sit behind a public model
// and new OpenAI-compatible providers need no code at all. Every adapter yields the same
// small set of events, so the rest of the app never knows which provider answered.

export interface ProviderConn {
  kind: ProviderKind;
  baseUrl: string;
  apiKey: string;
}

export interface ChatRequest {
  model: string;
  system: string;
  messages: ChatTurn[];
  maxTokens: number;
  temperature: number | null;
  /** Provider-specific body fields set by the admin (e.g. reasoning_effort). */
  extra: Record<string, unknown>;
  signal?: AbortSignal;
}

export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "usage"; input?: number; output?: number }
  | { type: "refusal" };

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
  }
}

const baseOf = (p: ProviderConn) => (p.baseUrl || PROVIDER_META[p.kind].defaultBaseUrl).replace(/\/+$/, "");

function authHeaders(p: ProviderConn): Record<string, string> {
  switch (p.kind) {
    case "anthropic":
      return { "x-api-key": p.apiKey, "anthropic-version": "2023-06-01" };
    case "google":
      return { "x-goog-api-key": p.apiKey };
    default:
      return p.apiKey ? { Authorization: `Bearer ${p.apiKey}` } : {};
  }
}

/** Pulls a readable message out of a provider's error response. */
async function readError(res: Response): Promise<ProviderError> {
  let detail = "";
  try {
    const text = await res.text();
    try {
      const j = JSON.parse(text);
      const e = Array.isArray(j) ? j[0]?.error : j?.error;
      detail = (typeof e === "string" ? e : e?.message) ?? j?.message ?? text;
    } catch {
      detail = text;
    }
  } catch {}
  return new ProviderError(`${res.status} ${String(detail || res.statusText).slice(0, 300)}`, res.status);
}

/** Yields the JSON payload of each `data:` line in a server-sent-events stream. */
async function* sse(res: Response): AsyncGenerator<unknown> {
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          yield JSON.parse(data);
        } catch {
          // Ignore keep-alives and partial junk.
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async function post(url: string, p: ProviderConn, body: unknown, signal?: AbortSignal): Promise<Response> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream", ...authHeaders(p) },
    body: JSON.stringify(body),
    signal,
    cache: "no-store",
  });
  if (!res.ok) throw await readError(res);
  return res;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

async function* openaiChat(p: ProviderConn, r: ChatRequest): AsyncGenerator<ChatEvent> {
  const body: Record<string, unknown> = {
    ...r.extra,
    model: r.model,
    messages: [{ role: "system", content: r.system }, ...r.messages],
    stream: true,
    stream_options: { include_usage: true },
  };
  // OpenAI's own API uses max_completion_tokens; most compatible APIs still expect max_tokens.
  body[p.kind === "openai" ? "max_completion_tokens" : "max_tokens"] = r.maxTokens;
  if (r.temperature !== null) body.temperature = r.temperature;

  const res = await post(`${baseOf(p)}/chat/completions`, p, body, r.signal);
  for await (const ev of sse(res) as AsyncGenerator<Json>) {
    if (ev?.error) throw new ProviderError(String(ev.error.message ?? ev.error));
    const choice = ev?.choices?.[0];
    const text = choice?.delta?.content;
    if (typeof text === "string" && text) yield { type: "text", text };
    if (choice?.delta?.refusal) yield { type: "refusal" };
    if (ev?.usage) yield { type: "usage", input: ev.usage.prompt_tokens, output: ev.usage.completion_tokens };
  }
}

async function* anthropicChat(p: ProviderConn, r: ChatRequest): AsyncGenerator<ChatEvent> {
  const body: Record<string, unknown> = {
    ...r.extra,
    model: r.model,
    system: r.system,
    messages: r.messages,
    max_tokens: r.maxTokens,
    stream: true,
  };
  // Newer Claude models reject sampling parameters, so only send one the admin set.
  if (r.temperature !== null) body.temperature = r.temperature;

  const res = await post(`${baseOf(p)}/v1/messages`, p, body, r.signal);
  for await (const ev of sse(res) as AsyncGenerator<Json>) {
    switch (ev?.type) {
      case "message_start":
        yield { type: "usage", input: ev.message?.usage?.input_tokens };
        break;
      case "content_block_delta":
        if (ev.delta?.type === "text_delta" && ev.delta.text) yield { type: "text", text: ev.delta.text };
        break;
      case "message_delta":
        if (ev.usage?.output_tokens !== undefined) yield { type: "usage", output: ev.usage.output_tokens };
        if (ev.delta?.stop_reason === "refusal") yield { type: "refusal" };
        break;
      case "error":
        throw new ProviderError(String(ev.error?.message ?? "Stream error"));
    }
  }
}

async function* geminiChat(p: ProviderConn, r: ChatRequest): AsyncGenerator<ChatEvent> {
  const generationConfig: Record<string, unknown> = { maxOutputTokens: r.maxTokens };
  if (r.temperature !== null) generationConfig.temperature = r.temperature;
  const { generationConfig: extraGen, ...extra } = r.extra as { generationConfig?: Record<string, unknown> };
  const body = {
    ...extra,
    systemInstruction: { parts: [{ text: r.system }] },
    contents: r.messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    generationConfig: { ...generationConfig, ...(extraGen ?? {}) },
  };
  const url = `${baseOf(p)}/models/${encodeURIComponent(r.model)}:streamGenerateContent?alt=sse`;
  const res = await post(url, p, body, r.signal);
  for await (const ev of sse(res) as AsyncGenerator<Json>) {
    if (ev?.error) throw new ProviderError(String(ev.error.message ?? ev.error));
    const cand = ev?.candidates?.[0];
    for (const part of cand?.content?.parts ?? []) {
      if (typeof part?.text === "string" && part.text && !part.thought) yield { type: "text", text: part.text };
    }
    if (cand?.finishReason === "SAFETY" || ev?.promptFeedback?.blockReason) yield { type: "refusal" };
    if (ev?.usageMetadata) {
      yield { type: "usage", input: ev.usageMetadata.promptTokenCount, output: ev.usageMetadata.candidatesTokenCount };
    }
  }
}

export function streamChat(p: ProviderConn, r: ChatRequest): AsyncGenerator<ChatEvent> {
  if (p.kind === "anthropic") return anthropicChat(p, r);
  if (p.kind === "google") return geminiChat(p, r);
  return openaiChat(p, r);
}

/** Model ids the provider offers, for the admin's model picker and connection test. */
export async function listProviderModels(p: ProviderConn): Promise<string[]> {
  const base = baseOf(p);
  const ids: string[] = [];
  if (p.kind === "google") {
    let pageToken = "";
    for (let i = 0; i < 5; i++) {
      const res = await fetch(`${base}/models?pageSize=200${pageToken ? `&pageToken=${pageToken}` : ""}`, {
        headers: authHeaders(p),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw await readError(res);
      const j: Json = await res.json();
      for (const m of j.models ?? []) {
        if (!m.supportedGenerationMethods || m.supportedGenerationMethods.includes("generateContent")) {
          ids.push(String(m.name).replace(/^models\//, ""));
        }
      }
      if (!j.nextPageToken) break;
      pageToken = encodeURIComponent(j.nextPageToken);
    }
  } else {
    const url = p.kind === "anthropic" ? `${base}/v1/models?limit=1000` : `${base}/models`;
    const res = await fetch(url, { headers: authHeaders(p), cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw await readError(res);
    const j: Json = await res.json();
    const list = Array.isArray(j) ? j : (j.data ?? j.models ?? []);
    for (const m of list) if (m?.id || m?.name) ids.push(String(m.id ?? m.name));
  }
  return [...new Set(ids)].sort();
}
