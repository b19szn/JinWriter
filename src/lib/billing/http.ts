import "server-only";
import { headers } from "next/headers";

/** The site's public base URL, e.g. https://jinwriter.com (no trailing slash). */
export async function siteUrl(): Promise<string> {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.SITE_URL;
  if (fixed) return fixed.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown
  ) {
    super(message);
  }
}

/** fetch + JSON with a timeout. Throws HttpError on non-2xx responses. */
export async function fetchJson<T = unknown>(url: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
  const { timeoutMs = 15000, ...rest } = init;
  const res = await fetch(url, { ...rest, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {}
  if (!res.ok) {
    const found = body && typeof body === "object" ? extractMessage(body as Record<string, unknown>) : null;
    const msg = found || `HTTP ${res.status}`;
    throw new HttpError(msg, res.status, body);
  }
  return body as T;
}

function extractMessage(b: Record<string, unknown>): string | null {
  const e = b.error as Record<string, unknown> | string | undefined;
  if (typeof e === "string") return e;
  if (e && typeof e.message === "string") return e.message;
  if (e && typeof e.detail === "string") return e.detail;
  if (typeof b.message === "string") return b.message;
  if (b.errors && typeof b.errors === "object") return JSON.stringify(b.errors).slice(0, 300);
  return null;
}

/** Flatten nested params into Stripe's form encoding: a[b][0][c]=v. */
export function formEncode(params: Record<string, unknown>, prefix = "", out = new URLSearchParams()): URLSearchParams {
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((item, i) => (typeof item === "object" ? formEncode(item, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(item))));
    else if (typeof v === "object") formEncode(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));
