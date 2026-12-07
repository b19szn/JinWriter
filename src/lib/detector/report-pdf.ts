"use client";

// Builds the downloadable AI-detection report as a real PDF, entirely in the browser.
// jsPDF is loaded only when someone clicks "Download report" (this module is imported lazily).

import { jsPDF } from "jspdf";
import { ENGINE_LABELS, VERDICT_LABELS, type DetectionResult } from "./shared";

export const BRAND = {
  name: "JinWriter",
  company: "AiVantage LLC",
  site: "jinwriter.com",
};

type RGB = [number, number, number];
const INK: RGB = [47, 63, 124];
const INK_DARK: RGB = [29, 38, 77];
const INK_LIGHT: RGB = [242, 245, 251];
const STONE_900: RGB = [28, 25, 23];
const STONE_600: RGB = [87, 83, 78];
const STONE_500: RGB = [120, 113, 108];
const STONE_300: RGB = [214, 211, 209];
const STONE_200: RGB = [231, 229, 228];
const STONE_50: RGB = [250, 250, 249];
const ROSE: RGB = [190, 18, 60];
const ROSE_BG: RGB = [255, 228, 230];
const AMBER: RGB = [180, 83, 9];
const AMBER_BG: RGB = [254, 243, 199];
const GREEN: RGB = [4, 120, 87];
const GREEN_BG: RGB = [209, 250, 229];
const WHITE: RGB = [255, 255, 255];

const level = (ai: number) =>
  ai >= 62 ? { fg: ROSE, bg: ROSE_BG, label: "Likely AI" } : ai >= 38 ? { fg: AMBER, bg: AMBER_BG, label: "Possibly AI" } : { fg: GREEN, bg: GREEN_BG, label: "Likely human" };

const SUMMARY: Record<DetectionResult["verdict"], string> = {
  ai: "This text shows strong, consistent markers of AI generation.",
  mostly_ai: "Most of this text reads as AI-generated, possibly with light human edits.",
  mixed: "This text mixes AI-like and human-like passages.",
  mostly_human: "This text reads mostly human, with a few AI-like passages.",
  human: "This text reads as human-written.",
};

export const DISCLAIMER_TITLE = "Important notice, disclaimer and limitation of liability";
export const DISCLAIMER = [
  `This report was generated automatically by ${BRAND.name}, a service of ${BRAND.company} ("we", "us"), using statistical and machine-learning methods. AI detection is probabilistic by nature: no AI detector, including this one, is 100% accurate. Results can include false positives (human writing flagged as AI) and false negatives (AI writing that is not detected), especially for short, edited, paraphrased, translated, technical, formulaic or non-native-English text.`,
  `The percentages in this report are estimates of likelihood, not facts. This report is not proof that any text was, or was not, written or assisted by artificial intelligence, and it must not be used as the sole basis for any academic, employment, disciplinary, legal, financial or other decision that affects any person. Any such decision should involve independent human review and give the author a fair opportunity to respond.`,
  `This report is provided "as is" and "as available", for informational purposes only, without warranties of any kind, express or implied, including any warranty of accuracy, completeness, reliability, merchantability, non-infringement or fitness for a particular purpose.`,
  `By generating, downloading, sharing or relying on this report, the user accepts full and sole responsibility and liability for how it is interpreted and used, and for every decision, action and consequence arising from it. To the maximum extent permitted by applicable law, ${BRAND.company}, ${BRAND.name} and their owners, affiliates, officers, employees and partners shall not be liable for any direct, indirect, incidental, special, consequential, exemplary or punitive damages, or any loss, claim or dispute, arising out of or related to this report or its use. The user agrees to indemnify and hold harmless ${BRAND.company} and ${BRAND.name} from any claim brought by a third party arising from the user's use of this report.`,
];
const FOOTER_NOTICE = "Probabilistic estimate, not proof. No AI detector is 100% accurate. The user assumes full responsibility for any use of this report.";

// The built-in PDF fonts only cover Western European characters (WinAnsi).
const WIN_ANSI_EXTRA = "ŒœŠšŸŽžƒˆ˜–—‘’‚“”„†‡•…‰‹›€™";
function clean(s: string): { text: string; replaced: boolean } {
  let replaced = false;
  const text = [...s.normalize("NFC").replace(/\t/g, "    ").replace(/[​-‍⁠﻿­]/g, "").replace(/ /g, " ")]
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
  const M = 48; // side margin
  const CW = W - M * 2; // content width
  const BOTTOM = H - 74; // keep clear of the footer
  let y = 0;

  doc.setProperties({
    title: `${BRAND.name} AI Detection Report ${id}`,
    subject: "AI detection report",
    author: `${BRAND.name} (${BRAND.company})`,
    creator: BRAND.name,
    keywords: "AI detection, report",
  });

  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const stroke = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const color = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const font = (size: number, style: "normal" | "bold" | "italic" = "normal", c: RGB = STONE_900) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    color(c);
  };
  const safe = (s: string) => clean(s).text;
  const wrap = (s: string, width: number): string[] => doc.splitTextToSize(safe(s), width) as string[];

  const newPage = () => {
    doc.addPage();
    y = 56;
    // Slim running header on continuation pages.
    font(8.5, "bold", INK);
    doc.text(`${BRAND.name} · AI Detection Report`, M, 34);
    font(8.5, "normal", STONE_500);
    doc.text(id, W - M, 34, { align: "right" });
    stroke(STONE_200);
    doc.setLineWidth(0.6);
    doc.line(M, 41, W - M, 41);
  };
  const ensure = (h: number) => {
    if (y + h > BOTTOM) newPage();
  };

  /** Paragraph of wrapped text; returns nothing, advances y. */
  const para = (s: string, o: { size?: number; style?: "normal" | "bold" | "italic"; c?: RGB; x?: number; width?: number; lh?: number; gap?: number } = {}) => {
    const size = o.size ?? 9.5;
    const lh = o.lh ?? size * 1.42;
    font(size, o.style ?? "normal", o.c ?? STONE_600);
    for (const line of wrap(s, o.width ?? CW)) {
      ensure(lh);
      font(size, o.style ?? "normal", o.c ?? STONE_600);
      doc.text(line, o.x ?? M, y + size * 0.8);
      y += lh;
    }
    y += o.gap ?? 0;
  };

  const heading = (title: string, sub?: string) => {
    ensure(sub ? 46 : 32);
    y += 8;
    fill(INK);
    doc.rect(M, y + 1, 3, 13, "F");
    font(12.5, "bold", STONE_900);
    doc.text(title, M + 10, y + 11.5);
    y += 20;
    if (sub) para(sub, { size: 8.5, c: STONE_500, gap: 4 });
    else y += 2;
  };

  const bar = (x: number, by: number, w: number, h: number, value: number, c: RGB) => {
    fill(STONE_200);
    doc.roundedRect(x, by, w, h, h / 2, h / 2, "F");
    const fw = Math.max(h, (w * Math.max(0, Math.min(100, value))) / 100);
    if (value > 0) {
      fill(c);
      doc.roundedRect(x, by, fw, h, h / 2, h / 2, "F");
    }
  };

  const logo = (x: number, ly: number, size: number) => {
    fill(WHITE);
    doc.roundedRect(x, ly, size, size, size * 0.22, size * 0.22, "F");
    // The ghost glyph from the site logo (24-unit viewBox), drawn as vector strokes.
    const s = (size * 0.62) / 24;
    const ox = x + (size - 24 * s) / 2;
    const oy = ly + (size - 24 * s) / 2;
    const P = (px: number, py: number) => [ox + px * s, oy + py * s];
    const k = 8 * 0.5523; // circle-to-bezier constant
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

  // ── Page 1 header band ──
  fill(INK);
  doc.rect(0, 0, W, 96, "F");
  fill(INK_DARK);
  doc.rect(0, 92, W, 4, "F");
  logo(M, 26, 40);
  font(20, "bold", WHITE);
  doc.text(BRAND.name, M + 52, 44);
  font(10.5, "normal", [199, 211, 238]);
  doc.text("AI Detection Report", M + 52, 61);
  font(8.5, "normal", [199, 211, 238]);
  doc.text(`Report ID  ${id}`, W - M, 38, { align: "right" });
  doc.text(
    `Generated  ${date.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`,
    W - M,
    52,
    { align: "right" }
  );
  doc.text(`${BRAND.site}`, W - M, 66, { align: "right" });

  // Short notice right under the brand; the full notice closes the report.
  y = 106;
  fill(INK_LIGHT);
  const notice = wrap(
    `Notice: AI detection is probabilistic and no detector is 100% accurate. This report is an estimate, not proof, and must not be the sole basis for any decision. The user is solely responsible for how this report is used. ${BRAND.company} accepts no liability. See the full notice at the end of this report.`,
    CW - 24
  );
  font(8, "normal", INK);
  const noticeH = notice.length * 10.5 + 12;
  doc.roundedRect(M, y, CW, noticeH, 5, 5, "F");
  notice.forEach((l, i) => doc.text(l, M + 12, y + 15 + i * 10.5));
  y += noticeH + 12;

  // ── Result summary card ──
  const tone = level(result.ai);
  const cardH = 150;
  fill(STONE_50);
  stroke(STONE_200);
  doc.setLineWidth(0.8);
  doc.roundedRect(M, y, CW, cardH, 8, 8, "FD");

  font(8, "bold", STONE_500);
  doc.text("AI PROBABILITY", M + 20, y + 26);
  font(46, "bold", tone.fg);
  doc.text(`${result.ai}%`, M + 18, y + 72);
  // Verdict chip
  font(9.5, "bold", tone.fg);
  const chip = VERDICT_LABELS[result.verdict];
  const chipW = doc.getTextWidth(chip) + 18;
  fill(tone.bg);
  doc.roundedRect(M + 20, y + 84, chipW, 18, 9, 9, "F");
  doc.text(chip, M + 29, y + 96.5);
  font(9, "normal", STONE_600);
  doc.text(wrap(SUMMARY[result.verdict], 190), M + 20, y + 120);

  // Key stats grid
  const flagged = result.sentences.filter((s) => s.ai >= 50).length;
  const stats: [string, string][] = [
    ["Human probability", `${result.human}%`],
    ["Confidence", result.confidence[0].toUpperCase() + result.confidence.slice(1)],
    ["AI-flagged sentences", `${flagged} of ${result.sentences.length}`],
    ["Share of words flagged", `${result.aiShare}%`],
    ["Words analysed", result.words.toLocaleString("en-US")],
    ["Hidden characters", String(result.hiddenChars)],
  ];
  const gx = M + 245;
  const colW = (CW - 245 - 16) / 2;
  stats.forEach(([label, value], i) => {
    const cx = gx + (i % 2) * colW;
    const cy = y + 22 + Math.floor(i / 2) * 40;
    font(7.5, "bold", STONE_500);
    doc.text(label.toUpperCase(), cx, cy);
    font(13, "bold", STONE_900);
    doc.text(value, cx, cy + 17);
  });
  y += cardH + 16;

  // Scale
  font(8, "bold", STONE_500);
  doc.text("HUMAN", M, y + 8);
  doc.text("AI", W - M, y + 8, { align: "right" });
  bar(M + 44, y + 2, CW - 66, 8, result.ai, tone.fg);
  y += 18;
  font(7.5, "normal", STONE_500);
  [0, 25, 50, 75, 100].forEach((t) => doc.text(`${t}%`, M + 44 + ((CW - 66) * t) / 100, y + 6, { align: "center" }));
  y += 18;

  // ── Warnings ──
  if (result.warnings.length || nonLatinIn(text)) {
    const notes = [...result.warnings];
    if (nonLatinIn(text)) notes.push("This text contains characters outside the Latin alphabet. They were analysed normally but are shown as \"?\" in this PDF.");
    const lines = notes.flatMap((n) => wrap(`•  ${n}`, CW - 24));
    const h = lines.length * 12.5 + 18;
    ensure(h + 6);
    fill(AMBER_BG);
    doc.roundedRect(M, y, CW, h, 6, 6, "F");
    font(9, "normal", [120, 53, 15]);
    lines.forEach((l, i) => doc.text(l, M + 12, y + 16 + i * 12.5));
    y += h + 10;
  }

  // ── Engines ──
  heading("Engine breakdown", "Each engine analyses the text independently. The final score blends them, giving the most weight to trained classifiers and growing stronger when engines agree.");
  for (const e of result.engines) {
    ensure(26);
    font(9.5, "bold", STONE_900);
    doc.text(e.label, M, y + 10);
    if (e.ai !== null) {
      const t = level(e.ai);
      bar(M + 170, y + 4, CW - 250, 7, e.ai, t.fg);
      font(9.5, "bold", t.fg);
      doc.text(`${e.ai}% AI`, W - M, y + 10, { align: "right" });
    } else {
      font(9, "italic", STONE_500);
      doc.text(e.note ?? "Not used", W - M, y + 10, { align: "right" });
    }
    y += 24;
  }

  // ── Forensic notes ──
  if (result.reasons.length) {
    heading("Forensic notes", `Observations from the ${ENGINE_LABELS.judge.toLowerCase()}.`);
    for (const r of result.reasons) {
      const lines = wrap(r, CW - 14);
      ensure(lines.length * 13 + 4);
      fill(INK);
      doc.circle(M + 3, y + 5.5, 1.6, "F");
      font(9.5, "normal", STONE_600);
      lines.forEach((l, i) => doc.text(l, M + 12, y + 8 + i * 13));
      y += lines.length * 13 + 4;
    }
  }

  // ── Signals ──
  if (result.signals.length) {
    heading("Writing signals", "Measured properties of the text. Arrows show whether each one points toward AI or human authorship, and how strongly.");
    const c1 = 150;
    const c2 = 96;
    const c3 = 58;
    const c4 = CW - c1 - c2 - c3;
    const head = () => {
      fill(INK_LIGHT);
      doc.rect(M, y, CW, 18, "F");
      font(7.5, "bold", INK);
      doc.text("SIGNAL", M + 8, y + 12);
      doc.text("MEASURED", M + c1 + 6, y + 12);
      doc.text("POINTS TO", M + c1 + c2 + 6, y + 12);
      doc.text("WHAT IT MEANS", M + c1 + c2 + c3 + 6, y + 12);
      y += 18;
    };
    ensure(40);
    head();
    for (const s of result.signals) {
      font(8.5, "normal", STONE_600);
      const detail = wrap(s.detail, c4 - 12);
      const label = wrap(s.label, c1 - 14);
      const value = wrap(s.value, c2 - 12);
      const rowH = Math.max(detail.length, label.length, value.length) * 11 + 10;
      if (y + rowH > BOTTOM) {
        newPage();
        head();
      }
      stroke(STONE_200);
      doc.setLineWidth(0.5);
      doc.line(M, y + rowH, W - M, y + rowH);
      font(8.5, "bold", STONE_900);
      label.forEach((l, i) => doc.text(l, M + 8, y + 13 + i * 11));
      font(8.5, "normal", STONE_600);
      value.forEach((l, i) => doc.text(l, M + c1 + 6, y + 13 + i * 11));
      const dir = s.direction === "ai" ? { t: "AI", c: ROSE } : { t: "Human", c: GREEN };
      font(8.5, "bold", dir.c);
      doc.text(`${dir.t} ${"|".repeat(Math.max(1, Math.round(s.strength * 4)))}`, M + c1 + c2 + 6, y + 13);
      font(8.5, "normal", STONE_600);
      detail.forEach((l, i) => doc.text(l, M + c1 + c2 + c3 + 6, y + 13 + i * 11));
      y += rowH;
    }
    y += 6;
  }

  // ── Sentence-by-sentence ──
  heading("Sentence-by-sentence analysis", "Every sentence of the submitted text with its own AI probability. Rows are shaded by risk: red is likely AI, amber possibly AI, green likely human.");
  {
    const cN = 28;
    const cP = 52;
    const cT = CW - cN - cP;
    const head = () => {
      fill(INK_LIGHT);
      doc.rect(M, y, CW, 18, "F");
      font(7.5, "bold", INK);
      doc.text("#", M + 8, y + 12);
      doc.text("AI %", M + cN + 6, y + 12);
      doc.text("SENTENCE", M + cN + cP + 6, y + 12);
      y += 18;
    };
    ensure(40);
    head();
    result.sentences.forEach((s, i) => {
      font(9, "normal", STONE_900);
      const lines = wrap(text.slice(s.start, s.end).replace(/\s*\n\s*/g, " "), cT - 14);
      const rowH = lines.length * 12 + 9;
      if (y + rowH > BOTTOM) {
        newPage();
        head();
      }
      const t = level(s.ai);
      fill(t.bg);
      doc.rect(M, y, CW, rowH, "F");
      fill(t.fg);
      doc.rect(M, y, 2.5, rowH, "F");
      stroke(WHITE);
      doc.setLineWidth(1);
      doc.line(M, y + rowH, W - M, y + rowH);
      font(8.5, "normal", STONE_500);
      doc.text(String(i + 1), M + 8, y + 13);
      font(9, "bold", t.fg);
      doc.text(`${s.ai}%`, M + cN + 6, y + 13);
      font(9, "normal", STONE_900);
      lines.forEach((l, k) => doc.text(l, M + cN + cP + 6, y + 13 + k * 12));
      y += rowH;
    });
    y += 8;
  }

  // ── Methodology ──
  heading("How this report was produced");
  const method: [string, string][] = [
    [ENGINE_LABELS.stylometry, "Measures properties that differ between people and language models: variation in sentence length (burstiness), vocabulary and phrasing that models overuse, transition-word openers, list and formatting patterns, personal voice, informal language and typing slips, and invisible watermark characters."],
    [ENGINE_LABELS.judge, "A large language model instructed to act as a forensic linguist. It rates the whole text and each sentence, and explains the evidence it relied on."],
    [ENGINE_LABELS.external, "A dedicated, trained AI-text classifier, used when enabled for this service."],
    ["Combined score", "The engines' results are combined in log-odds. Engines that agree reinforce each other; engines that disagree lower the confidence. A score of 100% means every engine and every sentence pointed strongly toward AI. It does not mean certainty."],
    ["Reading the percentage", "0–14%: human-written · 15–37%: likely human · 38–61%: mixed · 62–84%: likely AI · 85–100%: AI-generated. Confidence reflects text length and how much the engines agree. Results on texts under 150 words are less reliable."],
  ];
  for (const [t, d] of method) {
    ensure(30);
    para(t, { size: 9.5, style: "bold", c: STONE_900, gap: 1 });
    para(d, { size: 9, gap: 6 });
  }

  // ── Disclaimer ──
  {
    font(8.5, "normal", STONE_600);
    const blocks = DISCLAIMER.map((d) => wrap(d, CW - 28));
    const h = 40 + blocks.reduce((n, b) => n + b.length * 11.5 + 6, 0);
    if (y + h + 16 > BOTTOM) newPage();
    y += 10;
    fill([255, 251, 235]);
    stroke([217, 119, 6]);
    doc.setLineWidth(1);
    doc.roundedRect(M, y, CW, h, 6, 6, "FD");
    font(10.5, "bold", [120, 53, 15]);
    doc.text(DISCLAIMER_TITLE, M + 14, y + 22);
    let dy = y + 40;
    font(8.5, "normal", [68, 64, 60]);
    for (const b of blocks) {
      b.forEach((l, i) => doc.text(l, M + 14, dy + i * 11.5));
      dy += b.length * 11.5 + 6;
    }
    y += h + 10;
  }

  // ── Footer on every page ──
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    stroke(STONE_300);
    doc.setLineWidth(0.6);
    doc.line(M, H - 52, W - M, H - 52);
    font(8, "bold", INK);
    doc.text(`${BRAND.name}`, M, H - 38);
    const bw = doc.getTextWidth(`${BRAND.name}`);
    font(8, "normal", STONE_500);
    doc.text(`  ·  a service of ${BRAND.company}  ·  ${BRAND.site}  ·  Report ${id}`, M + bw, H - 38);
    doc.text(`Page ${p} of ${pages}`, W - M, H - 38, { align: "right" });
    font(7, "italic", STONE_500);
    doc.text(FOOTER_NOTICE, M, H - 26);
  }

  return doc;
}

const nonLatinIn = (s: string) => clean(s).replaced;

/** Builds the report and starts the download. */
export function downloadReport(result: DetectionResult, text: string): string {
  const id = reportId();
  const doc = buildReport(result, text, { id });
  doc.save(`${BRAND.name}-AI-Detection-Report-${id}.pdf`);
  return id;
}
