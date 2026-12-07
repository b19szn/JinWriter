"use client";

import type { DetectionResult } from "./shared";

export type ScanResponse = { ok: true; result: DetectionResult } | { ok: false; error: string; upgrade?: boolean };

/** Runs a scan through /api/detect. The route also counts it against the plan's daily limit. */
export async function scanText(text: string, signal?: AbortSignal): Promise<ScanResponse> {
  try {
    const res = await fetch("/api/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal,
    });
    const j = await res.json().catch(() => null);
    if (!res.ok || !j?.result) return { ok: false, error: j?.error ?? "The scan failed. Please try again.", upgrade: Boolean(j?.upgrade) };
    return { ok: true, result: j.result as DetectionResult };
  } catch (err) {
    if ((err as Error)?.name === "AbortError") return { ok: false, error: "Scan cancelled." };
    return { ok: false, error: "Couldn't reach the detector. Check your connection and try again." };
  }
}

// ── Reading uploaded documents ──────────────────────────────────────────────

const decodeXmlEntities = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, "&");

/** Finds one file inside a .zip (a .docx is a zip) and returns its bytes. */
async function unzipEntry(buf: ArrayBuffer, wanted: string): Promise<Uint8Array | null> {
  const v = new DataView(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65_557); i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;
  const entries = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  for (let n = 0; n < entries && v.getUint32(p, true) === 0x02014b50; n++) {
    const method = v.getUint16(p + 10, true);
    const size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true);
    const extraLen = v.getUint16(p + 30, true);
    const commentLen = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(buf, p + 46, nameLen));
    if (name === wanted) {
      const dataStart = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const data = new Uint8Array(buf, dataStart, size);
      if (method === 0) return data;
      if (method !== 8) return null;
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return null;
}

async function readDocx(file: File): Promise<string> {
  const xmlBytes = await unzipEntry(await file.arrayBuffer(), "word/document.xml");
  if (!xmlBytes) throw new Error("That .docx file couldn't be read.");
  const xml = new TextDecoder().decode(xmlBytes);
  const body = xml.replace(/<w:tab\/>/g, "\t").replace(/<w:br[^>]*\/>/g, "\n");
  const paragraphs = body.split(/<\/w:p>/).map((p) =>
    decodeXmlEntities([...p.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(""))
  );
  return paragraphs.map((p) => p.trim()).filter(Boolean).join("\n\n");
}

export const ACCEPTED_FILES = ".txt,.md,.markdown,.docx,.html,.htm,.rtf";

/** Extracts plain text from an uploaded document. */
export async function readDocument(file: File): Promise<string> {
  if (file.size > 15 * 1024 * 1024) throw new Error("That file is larger than 15 MB.");
  const name = file.name.toLowerCase();
  if (name.endsWith(".docx")) return readDocx(file);
  if (name.endsWith(".pdf") || name.endsWith(".doc")) throw new Error("PDF and old .doc files aren't supported yet. Save as .docx or copy the text in.");
  const raw = await file.text();
  if (name.endsWith(".html") || name.endsWith(".htm")) {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    doc.querySelectorAll("script,style,noscript").forEach((el) => el.remove());
    return (doc.body?.innerText ?? doc.body?.textContent ?? "").trim();
  }
  if (name.endsWith(".rtf")) {
    return raw
      .replace(/\\par[d]?/g, "\n")
      .replace(/\{\\\*[^}]*\}|\\[a-z]+-?\d* ?|[{}]/gi, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  return raw;
}
