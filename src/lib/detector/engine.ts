import "server-only";
import { open } from "@/lib/billing/secretbox";
import { runClassifier, type ClassifierResult } from "./classifier";
import { getDetectorConfig } from "./config";
import { runExternal, type ExternalResult } from "./external";
import { runJudge, type JudgeResult } from "./judge";
import { analyzeStylometry } from "./stylometry";
import {
  ENGINE_LABELS,
  clamp,
  logit,
  sigmoid,
  verdictFor,
  wordsOf,
  type DetectionResult,
  type EngineResult,
} from "./shared";

// Runs every available engine in parallel and blends them in log-odds space. The weights
// follow measured accuracy: the built-in deep-learning classifier (AUC 0.997 on our test set)
// leads, a paid vendor classifier (when configured) is next, the LLM judge adds a second
// opinion, and stylometry (AUC 0.86) only nudges. Stylometry always runs, so a scan still
// returns a result if every other engine is down.

const WEIGHTS = { classifier: 4, external: 3, judge: 1.2, stylometry: 0.6 } as const;

const pct = (p: number) => Math.round(clamp(p, 0, 1) * 100);

export async function detect(
  text: string,
  userId: string,
  signal?: AbortSignal,
  opts: { external?: boolean } = {}
): Promise<DetectionResult> {
  const config = await getDetectorConfig();
  const stylo = analyzeStylometry(text);
  const segs = stylo.segments;
  const warnings: string[] = [];

  const apiKey = open(config.externalSecrets).apiKey ?? "";
  const [classR, judgeR, externalR] = await Promise.allSettled([
    runClassifier(text, segs, signal),
    runJudge(config.judge, segs, userId, signal),
    opts.external === false ? Promise.resolve(null) : runExternal(config.externalKind, apiKey, text, segs, signal),
  ]);

  const classifier: ClassifierResult | null = classR.status === "fulfilled" ? classR.value : null;
  if (classR.status === "rejected") console.error("[detector] Classifier failed:", classR.reason);
  const judge: JudgeResult | null = judgeR.status === "fulfilled" ? judgeR.value : null;
  const external: ExternalResult | null = externalR.status === "fulfilled" ? externalR.value : null;
  if (judgeR.status === "rejected") console.error("[detector] Judge failed:", judgeR.reason);
  if (externalR.status === "rejected") console.error(`[detector] ${config.externalKind} failed:`, externalR.reason);

  const engines: EngineResult[] = [
    classifier
      ? { id: "classifier", label: ENGINE_LABELS.classifier, ai: pct(classifier.p), status: "ok" }
      : { id: "classifier", label: ENGINE_LABELS.classifier, ai: null, status: classR.status === "rejected" ? "error" : "skipped",
          note: classR.status === "rejected" ? "Temporarily unavailable" : "Text too short" },
    { id: "stylometry", label: ENGINE_LABELS.stylometry, ai: pct(stylo.p), status: "ok" },
    judge
      ? { id: "judge", label: ENGINE_LABELS.judge, ai: pct(judge.p), status: "ok" }
      : { id: "judge", label: ENGINE_LABELS.judge, ai: null, status: judgeR.status === "rejected" ? "error" : "skipped",
          note: judgeR.status === "rejected" ? "Temporarily unavailable" : "Not enabled" },
    external
      ? { id: "external", label: ENGINE_LABELS.external, ai: pct(external.p), status: "ok" }
      : { id: "external", label: ENGINE_LABELS.external, ai: null, status: externalR.status === "rejected" ? "error" : "skipped",
          note: externalR.status === "rejected" ? "Temporarily unavailable" : config.externalKind === "none" ? "Not enabled" : "Text too short" },
  ];
  if (engines.some((e) => e.status === "error")) warnings.push("One detection engine was unavailable, so this result relies on the others.");

  // ── Document score ──
  const parts: [number, number][] = [[WEIGHTS.stylometry, stylo.p]];
  if (classifier) parts.push([WEIGHTS.classifier, classifier.p]);
  if (judge) parts.push([WEIGHTS.judge, judge.p]);
  if (external) parts.push([WEIGHTS.external, external.p]);
  const blend = (ps: [number, number][]) => {
    const w = ps.reduce((n, [wt]) => n + wt, 0);
    return sigmoid(ps.reduce((n, [wt, p]) => n + wt * logit(p), 0) / w);
  };
  // Independent engines that agree are stronger evidence than any one of them: when every engine
  // points the same way, the combined log-odds grow instead of staying at the average.
  const zs = parts.map(([, q]) => logit(q));
  const agree = zs.every((v) => v > 0.5) || zs.every((v) => v < -0.5);
  let z = logit(blend(parts));
  if (agree && zs.length > 1) z *= 1 + 0.4 * (zs.length - 1);
  // Sentence-level consensus: if every sentence reads the same way, the document does too.
  const docSentences = stylo.sentenceP.map((sp, i) => {
    const cs = classifier?.sentenceP.get(i);
    const js = judge?.sentenceP.get(i);
    const es = external?.sentenceP.get(i);
    const sv: [number, number][] = [[WEIGHTS.stylometry, sp]];
    if (cs !== undefined) sv.push([WEIGHTS.classifier, cs]);
    if (js !== undefined) sv.push([WEIGHTS.judge, js]);
    if (es !== undefined) sv.push([WEIGHTS.external, es]);
    return blend(sv);
  });
  if (docSentences.length >= 3) {
    if (z > 1.5 && docSentences.every((q) => q >= 0.8)) z += 1.5;
    else if (z < -1.5 && docSentences.every((q) => q <= 0.2)) z -= 1.5;
  }
  const p = sigmoid(z);

  // ── Sentence scores ──
  const sentences = segs.map((s, i) => {
    const sp: [number, number][] = [[WEIGHTS.stylometry, stylo.sentenceP[i]]];
    const c = classifier?.sentenceP.get(i);
    if (c !== undefined) sp.push([WEIGHTS.classifier, c]);
    const j = judge?.sentenceP.get(i);
    if (j !== undefined) sp.push([WEIGHTS.judge, j]);
    const e = external?.sentenceP.get(i);
    if (e !== undefined) sp.push([WEIGHTS.external, e]);
    // Keep sentences consistent with the overall verdict.
    sp.push([1, p]);
    return { start: s.start, end: s.end, ai: pct(blend(sp)) };
  });

  // ── Summary ──
  const words = wordsOf(text).length;
  const wordsPer = segs.map((s) => wordsOf(s.text).length);
  const aiWords = sentences.reduce((n, s, i) => n + (s.ai >= 50 ? wordsPer[i] : 0), 0);
  const ai = pct(p);

  // Stylometry is a weak signal, so when a trained classifier ran, disagreement with it alone
  // doesn't make the result doubtful.
  const scores = engines
    .filter((e) => e.ai !== null && !(classifier && e.id === "stylometry"))
    .map((e) => e.ai as number);
  const spread = Math.max(...scores) - Math.min(...scores);
  const decisive = Math.abs(ai - 50);
  let confidence: DetectionResult["confidence"] =
    words < 80 ? "low" : spread > 55 ? "low" : decisive >= 30 && words >= 150 && (scores.length > 1 || decisive >= 40 || classifier) ? "high" : "medium";
  if (words < 150 && confidence === "high") confidence = "medium";

  if (words < 80) warnings.push("Short texts are hard to judge reliably. For the most accurate result, scan at least 150 words.");
  if (stylo.hiddenChars) warnings.push(`${stylo.hiddenChars} hidden character${stylo.hiddenChars === 1 ? "" : "s"} found. Invisible characters like these are sometimes left behind by AI tools.`);
  if (spread > 55) warnings.push("The engines disagree strongly about this text, so treat the score with caution.");

  return {
    ai,
    human: 100 - ai,
    verdict: verdictFor(ai),
    confidence,
    aiShare: words ? Math.round((aiWords * 100) / words) : 0,
    words,
    engines,
    signals: stylo.signals.filter((s) => s.direction !== "neutral").sort((a, b) => b.strength - a.strength),
    sentences,
    reasons: judge?.reasons ?? [],
    hiddenChars: stylo.hiddenChars,
    warnings,
  };
}
