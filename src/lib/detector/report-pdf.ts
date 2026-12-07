"use client";

// Builds the downloadable AI-detection report: one clear, plain-language A4 page, made
// entirely in the browser. jsPDF is loaded only when someone clicks "Download report"
// (this module is imported lazily).

import { jsPDF } from "jspdf";
import { VERDICT_LABELS, type DetectionResult, type DetectorSignal } from "./shared";

export const BRAND = {
  name: "JinWriter",
  company: "AiVantage LLC",
  site: "jinwriter.com",
};

type RGB = [number, number, number];
const INK: RGB = [47, 63, 124];
const INK_DARK: RGB = [29, 38, 77];
const INK_SOFT: RGB = [199, 211, 238];
const INK_LIGHT: RGB = [242, 245, 251];
const TEXT: RGB = [28, 25, 23];
const BODY: RGB = [68, 64, 60];
const MUTED: RGB = [120, 113, 108];
const LINE: RGB = [231, 229, 228];
const PANEL: RGB = [250, 250, 249];
const WHITE: RGB = [255, 255, 255];

const tone = (ai: number) =>
  ai >= 62
    ? { fg: [190, 18, 60] as RGB, bg: [255, 228, 230] as RGB }
    : ai >= 38
      ? { fg: [180, 83, 9] as RGB, bg: [254, 243, 199] as RGB }
      : { fg: [4, 120, 87] as RGB, bg: [209, 250, 229] as RGB };

/** One plain sentence per verdict, for readers with no technical background. */
const MEANING: Record<DetectionResult["verdict"], string> = {
  ai: "This text looks like it was written by an AI tool such as ChatGPT.",
  mostly_ai: "Most of this text looks like it was written by an AI tool, possibly with some human editing.",
  mixed: "Parts of this text look AI-written and parts look human-written.",
  mostly_human: "This text looks mostly human-written, with a few parts that resemble AI writing.",
  human: "This text looks like it was written by a person.",
};

/** Plain-language explanations of the strongest signals. */
function plainReason(s: DetectorSignal): string | null {
  const ai = s.direction === "ai";
  const example = s.detail.match(/Found: ([^.…]+)/)?.[1]?.split(", ").slice(0, 3).join(", ");
  const phrase = s.detail.match(/“([^”]+)”/)?.[1];
  switch (s.id) {
    case "burstiness": return ai ? "The sentences are all about the same length. AI tools tend to write this way." : "Sentence lengths vary naturally, as they do in human writing.";
    case "vocabulary": return ai ? `It uses words that AI tools overuse${example ? ` (for example: ${example})` : ""}.` : null;
    case "phrases": return ai ? `It contains phrases AI tools often use${phrase ? `, such as "${phrase}"` : ""}.` : null;
    case "plain": return "It uses plain, simple wording without the typical AI vocabulary.";
    case "transitions": return ai ? 'Many sentences start with words like "Furthermore", "Moreover" or "Additionally".' : null;
    case "informal": return ai ? null : "It has casual words, slang or small typing mistakes that people naturally make.";
    case "voice": return ai ? "It has no personal voice (no \"I\", \"we\" or contractions like \"don't\")." : "It has a personal voice (\"I\", \"we\", contractions like \"don't\").";
    case "questions": return ai ? null : "It includes questions or exclamations, which make writing feel human.";
    case "dashes": return ai ? "It uses many long dashes (—), a habit of recent AI tools." : null;
    case "structure": return ai ? "It is formatted like a chatbot answer, with headings or bold labels." : null;
    case "triplets": return ai ? 'It often lists things in threes ("X, Y, and Z"), a common AI pattern.' : null;
    case "specifics": return ai ? null : "It includes specific details such as numbers, names or quotes.";
    case "hidden": return "It contains invisible characters that some AI tools leave behind.";
    case "paragraphs": return ai ? "The paragraphs are almost exactly the same size." : null;
    case "wordlength": return ai ? "It uses many long, formal words." : "It uses short, everyday words.";
    default: return null;
  }
}

export const DISCLAIMER = `This report was created automatically by ${BRAND.name}, a service of ${BRAND.company}. AI detection is based on probability, and no AI detector, including this one, is 100% accurate: results can be wrong in either direction (human writing marked as AI, or AI writing not detected). The score is an estimate, not proof, and must not be used as the only basis for any academic, employment, legal or other decision about any person. This report is provided "as is", without any warranty of any kind. By downloading, sharing or using this report, the user accepts full and sole responsibility and liability for how it is used and for any consequences. To the fullest extent permitted by law, ${BRAND.company} and ${BRAND.name} are not liable for any damages, losses or claims arising from this report or its use, and the user agrees to indemnify and hold them harmless from any third-party claim related to the user's use of it.`;

// The built-in PDF fonts only cover Western European characters (WinAnsi).
const WIN_ANSI_EXTRA = "ŒœŠšŸŽžƒˆ˜–—‘’‚“”„†‡•…‰‹›€™";
function clean(s: string): { text: string; replaced: boolean } {
  let replaced = false;
  const text = [...s.normalize("NFC").replace(/\t/g, " ").replace(/[​-‍⁠﻿­]/g, "").replace(/ /g, " ")]
    .map((ch) => {
      const c = ch.codePointAt(0)!;
      if (ch === "\n" || (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_ANSI_EXTRA.includes(ch)) return ch;
      replaced = true;
      return "?";
    })
    .join("");
  return { text, replaced };
}

export function reportId(): string {
  const t = Date.now().toString(36).toUpperCase();
  const r = Array.from(crypto.getRandomValues(new Uint8Array(3)), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `JW-${t}-${r}`;
}

export function buildReport(result: DetectionResult, text: string, opts: { id?: string; date?: Date } = {}): jsPDF {
  const id = opts.id ?? reportId();
  const date = opts.date ?? new Date();
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const CW = W - M * 2;
  const t = tone(result.ai);

  doc.setProperties({
    title: `${BRAND.name} AI Detection Report ${id}`,
    subject: "AI detection report",
    author: `${BRAND.name} (${BRAND.company})`,
    creator: BRAND.name,
  });

  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const stroke = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const font = (size: number, style: "normal" | "bold" | "italic" = "normal", c: RGB = TEXT) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(c[0], c[1], c[2]);
  };
  const wrap = (s: string, width: number): string[] => doc.splitTextToSize(clean(s).text, width) as string[];
  const lines = (ls: string[], x: number, y: number, lh: number) => ls.forEach((l, i) => doc.text(l, x, y + i * lh));
  const section = (title: string, y: number) => {
    fill(INK);
    doc.rect(M, y - 9, 3, 12, "F");
    font(11.5, "bold");
    doc.text(title, M + 10, y + 1);
  };

  const logo = (x: number, ly: number, size: number) => {
    fill(WHITE);
    doc.roundedRect(x, ly, size, size, size * 0.22, size * 0.22, "F");
    // The ghost glyph from the site logo (24-unit viewBox), drawn as vector strokes.
    const s = (size * 0.62) / 24;
    const ox = x + (size - 24 * s) / 2;
    const oy = ly + (size - 24 * s) / 2;
    const P = (px: number, py: number) => [ox + px * s, oy + py * s];
    const k = 8 * 0.5523;
    stroke(INK);
    doc.setLineWidth(2.5 * s);
    doc.setLineCap("round");
    doc.setLineJoin("round");
    doc.path([
      { op: "m", c: P(4, 22) },
      { op: "l", c: P(4, 10) },
      { op: "c", c: [...P(4, 10 - k), ...P(12 - k, 2), ...P(12, 2)] },
      { op: "c", c: [...P(12 + k, 2), ...P(20, 10 - k), ...P(20, 10)] },
      { op: "l", c: P(20, 22) },
      { op: "l", c: P(17, 19) },
      { op: "l", c: P(14.5, 21.5) },
      { op: "l", c: P(12, 19) },
      { op: "l", c: P(9.5, 21.5) },
      { op: "l", c: P(7, 19) },
      { op: "h", c: [] },
    ]);
    doc.stroke();
    fill(INK);
    const [e1x, e1y] = P(9, 10);
    const [e2x, e2y] = P(15, 10);
    doc.circle(e1x, e1y, 1.5 * s, "F");
    doc.circle(e2x, e2y, 1.5 * s, "F");
  };

  // ── Header ──
  fill(INK);
  doc.rect(0, 0, W, 90, "F");
  fill(INK_DARK);
  doc.rect(0, 86, W, 4, "F");
  logo(M, 24, 40);
  font(20, "bold", WHITE);
  doc.text(BRAND.name, M + 52, 42);
  font(10.5, "normal", INK_SOFT);
  doc.text("AI Detection Report", M + 52, 59);
  font(8.5, "normal", INK_SOFT);
  doc.text(`Report ID: ${id}`, W - M, 38, { align: "right" });
  doc.text(`Date: ${date.toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" })}`, W - M, 52, { align: "right" });
  doc.text(BRAND.site, W - M, 66, { align: "right" });

  // ── Short notice under the brand ──
  let y = 102;
  font(8, "normal", INK);
  const notice = wrap(
    `Please note: no AI detector is 100% accurate. This score is an estimate, not proof. The person using this report is fully responsible for how it is used. See the notice at the bottom of this page.`,
    CW - 24
  );
  fill(INK_LIGHT);
  doc.roundedRect(M, y, CW, notice.length * 10.5 + 12, 5, 5, "F");
  font(8, "normal", INK);
  lines(notice, M + 12, y + 15, 10.5);
  y += notice.length * 10.5 + 26;

  // ── The result ──
  const cardH = 132;
  fill(PANEL);
  stroke(LINE);
  doc.setLineWidth(0.8);
  doc.roundedRect(M, y, CW, cardH, 8, 8, "FD");

  font(8, "bold", MUTED);
  doc.text("RESULT", M + 20, y + 24);
  font(50, "bold", t.fg);
  doc.text(`${result.ai}%`, M + 18, y + 72);
  font(10, "normal", MUTED);
  doc.text("chance of AI writing", M + 20, y + 90);
  const chip = VERDICT_LABELS[result.verdict];
  font(10, "bold", t.fg);
  const chipW = doc.getTextWidth(chip) + 20;
  fill(t.bg);
  doc.roundedRect(M + 20, y + 100, chipW, 19, 9.5, 9.5, "F");
  doc.text(chip, M + 30, y + 113);

  // Right side: what it means, in one sentence, plus two simple numbers.
  const rx = M + 230;
  const rw = CW - 250;
  font(8, "bold", MUTED);
  doc.text("WHAT THIS MEANS", rx, y + 24);
  font(11, "normal", TEXT);
  const meaning = wrap(MEANING[result.verdict], rw);
  lines(meaning, rx, y + 42, 14.5);
  const flagged = result.sentences.filter((s) => s.ai >= 50).length;
  const statsY = y + 42 + meaning.length * 14.5 + 14;
  const stat = (label: string, value: string, x: number) => {
    font(16, "bold", TEXT);
    doc.text(value, x, statsY + 6);
    font(8, "normal", MUTED);
    doc.text(label, x, statsY + 20);
  };
  stat("human-written", `${result.human}%`, rx);
  stat("sentences look AI-written", `${flagged} of ${result.sentences.length}`, rx + rw / 2);
  y += cardH + 16;

  // Simple scale
  font(8, "bold", MUTED);
  doc.text("Human", M, y + 8);
  doc.text("AI", W - M, y + 8, { align: "right" });
  const bx = M + 40;
  const bw = CW - 62;
  fill(LINE);
  doc.roundedRect(bx, y + 2, bw, 8, 4, 4, "F");
  if (result.ai > 0) {
    fill(t.fg);
    doc.roundedRect(bx, y + 2, Math.max(8, (bw * result.ai) / 100), 8, 4, 4, "F");
  }
  y += 32;

  // ── Why ──
  const aiSide = result.ai >= 50;
  const ordered = [...result.signals].sort((a, b) => Number((b.direction === "ai") === aiSide) - Number((a.direction === "ai") === aiSide) || b.strength - a.strength);
  const reasons = [...new Set(ordered.map(plainReason).filter((r): r is string => !!r))].slice(0, 4);
  if (reasons.length) {
    section("Why we got this result", y);
    y += 18;
    for (const r of reasons) {
      font(10, "normal", BODY);
      const rl = wrap(r, CW - 16);
      fill(t.fg);
      doc.circle(M + 4, y - 3, 2, "F");
      font(10, "normal", BODY);
      lines(rl, M + 14, y, 13.5);
      y += rl.length * 13.5 + 4;
    }
    y += 12;
  }

  // ── Sentences that look most like AI ──
  const DISCLAIMER_TOP = H - 64 - 118; // keep room for the notice and footer
  const top = result.sentences
    .map((s, i) => ({ ...s, i }))
    .filter((s) => s.ai >= 50)
    .sort((a, b) => b.ai - a.ai || a.i - b.i)
    .slice(0, 4);
  if (top.length && y + 60 < DISCLAIMER_TOP) {
    section(top.length === 1 ? "The sentence that looks most like AI" : "Sentences that look most like AI", y);
    y += 14;
    for (const s of top) {
      font(9.5, "normal", TEXT);
      let sl = wrap(text.slice(s.start, s.end).replace(/\s*\n\s*/g, " "), CW - 70);
      if (sl.length > 2) sl = [sl[0], `${sl[1].replace(/\s*\S*$/, "")} …`];
      const rowH = sl.length * 12.5 + 12;
      if (y + rowH > DISCLAIMER_TOP) break;
      const st = tone(s.ai);
      fill(st.bg);
      doc.roundedRect(M, y, CW, rowH, 4, 4, "F");
      font(10, "bold", st.fg);
      doc.text(`${s.ai}%`, M + 12, y + 16);
      font(9.5, "normal", TEXT);
      lines(sl, M + 58, y + 16, 12.5);
      y += rowH + 6;
    }
  }

  // ── Notice (bottom of the page) ──
  font(7.5, "normal", BODY);
  const legal = wrap(DISCLAIMER, CW - 24);
  const nonLatin = clean(text).replaced;
  const extra = nonLatin ? wrap('Letters outside the Latin alphabet were analysed normally but are shown as "?" in this PDF.', CW - 24) : [];
  const boxH = 30 + (legal.length + extra.length) * 9.6;
  const by = H - 62 - boxH;
  fill([255, 251, 235]);
  stroke([217, 119, 6]);
  doc.setLineWidth(0.8);
  doc.roundedRect(M, by, CW, boxH, 6, 6, "FD");
  font(9, "bold", [120, 53, 15]);
  doc.text("Important notice and limitation of liability", M + 12, by + 17);
  font(7.5, "normal", BODY);
  lines(legal, M + 12, by + 31, 9.6);
  if (extra.length) {
    font(7.5, "italic", MUTED);
    lines(extra, M + 12, by + 31 + legal.length * 9.6, 9.6);
  }

  // ── Footer ──
  stroke(LINE);
  doc.setLineWidth(0.6);
  doc.line(M, H - 44, W - M, H - 44);
  font(8, "bold", INK);
  doc.text(BRAND.name, M, H - 30);
  const nw = doc.getTextWidth(BRAND.name);
  font(8, "normal", MUTED);
  doc.text(`  ·  a service of ${BRAND.company}  ·  ${BRAND.site}`, M + nw, H - 30);
  doc.text(`Report ${id}`, W - M, H - 30, { align: "right" });

  return doc;
}

/** Builds the report and starts the download. */
export function downloadReport(result: DetectionResult, text: string): string {
  const id = reportId();
  buildReport(result, text, { id }).save(`${BRAND.name}-AI-Detection-Report-${id}.pdf`);
  return id;
}
