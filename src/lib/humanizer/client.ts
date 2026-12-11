"use client";

import type { HumanizeLevel, HumanizeMode, HumanizeStreamLine } from "./shared";

export type HumanizeOutcome =
  | { ok: true; text: string; before: number; after: number; kept: number; total: number }
  | { ok: false; error: string; upgrade?: boolean };

/** Calls /api/humanize and reports progress as each part of the text is rewritten. */
export async function humanizeText(
  text: string,
  mode: HumanizeMode,
  level: HumanizeLevel,
  model: string | null,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<HumanizeOutcome> {
  let res: Response;
  try {
    res = await fetch("/api/humanize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, mode, level, model }),
      signal,
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") return { ok: false, error: "Cancelled." };
    return { ok: false, error: "Couldn't reach the humanizer. Check your connection and try again." };
  }
  if (!res.ok || !res.body) {
    const j = await res.json().catch(() => null);
    return { ok: false, error: j?.error ?? "The humanizer failed. Please try again.", upgrade: Boolean(j?.upgrade) };
  }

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
        if (!line) continue;
        let ev: HumanizeStreamLine;
        try {
          ev = JSON.parse(line);
        } catch {
          continue;
        }
        if (ev.t === "progress") onProgress(ev.done, ev.total);
        else if (ev.t === "done") return { ok: true, text: ev.text, before: ev.before, after: ev.after, kept: ev.kept, total: ev.total };
        else if (ev.t === "error") return { ok: false, error: ev.v, upgrade: ev.upgrade };
      }
    }
  } catch (err) {
    if ((err as Error)?.name === "AbortError") return { ok: false, error: "Cancelled." };
  }
  return { ok: false, error: "The connection was interrupted. Please try again." };
}
