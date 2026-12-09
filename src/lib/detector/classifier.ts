import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { InferenceSession } from "onnxruntime-node";
import type { Tokenizer } from "@huggingface/tokenizers";
import { wordsOf, type Segment } from "./shared";

// A trained deep-learning detector: RoBERTa-base fine-tuned to tell human from AI text
// across many model families (fakespot-ai/roberta-base-ai-text-detection-v1, Apache-2.0),
// run locally with ONNX Runtime. On our labelled test set (RAID benchmark samples, student
// essays, Wikipedia, literature and current-model output) it separated human from AI text
// with an AUC of 0.997, far ahead of statistics or a prompted LLM, so it carries the most
// weight in the blend.
//
// The model files are fetched once per server instance from Hugging Face at a pinned
// revision, checked against their SHA-256, and cached on local disk.

const REPO = "hbhanushali/fakespot-ai-detector-onnx";
const REVISION = "e2fddfefe101446f4626061424e156c9058092e0";
const MODEL_FILE = { path: "onnx/model_quantized.onnx", sha256: "281ef30951446c20ef87a2dc3f37d8c68d17a241fee6b57adc13b78d162cd563" };
const AI_LABEL = 1; // config.json: { 0: "Human", 1: "AI" }

/** RoBERTa reads at most 512 positions, two of which are the <s> and </s> markers. */
const MAX_TOKENS = 510;
/** A trailing window shorter than this is too little context, so it borrows earlier sentences. */
const MIN_TAIL_TOKENS = 200;

export interface ClassifierResult {
  /** 0–1 AI probability for the whole text. */
  p: number;
  /** segment index → 0–1, the score of the window the sentence was read in. */
  sentenceP: Map<number, number>;
  windows: number;
}

interface Loaded {
  session: InferenceSession;
  tokenizer: Tokenizer;
  ort: typeof import("onnxruntime-node");
}

const cacheDir = () => path.join(process.env.JW_MODEL_CACHE || tmpdir(), "jinwriter-models", REPO.replace("/", "__"), REVISION);
const urlFor = (file: string) => `https://huggingface.co/${REPO}/resolve/${REVISION}/${file}`;

async function fetchFile(file: string, sha256?: string): Promise<Buffer> {
  const dest = path.join(cacheDir(), file);
  try {
    if ((await stat(dest)).size > 0) return await readFile(dest);
  } catch {
    /* not cached yet */
  }
  const res = await fetch(urlFor(file), { signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`Model download failed (${res.status}) for ${file}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (sha256 && createHash("sha256").update(buf).digest("hex") !== sha256) throw new Error(`Checksum mismatch for ${file}`);
  await mkdir(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.${process.pid}.${Date.now()}.part`;
  await writeFile(tmp, buf);
  await rename(tmp, dest);
  return buf;
}

let loading: Promise<Loaded> | null = null;

function load(): Promise<Loaded> {
  loading ??= (async () => {
    const [ort, { Tokenizer }] = await Promise.all([import("onnxruntime-node"), import("@huggingface/tokenizers")]);
    const [model, tokJson, tokConfig] = await Promise.all([
      fetchFile(MODEL_FILE.path, MODEL_FILE.sha256),
      fetchFile("tokenizer.json"),
      fetchFile("tokenizer_config.json"),
    ]);
    const tokenizer = new Tokenizer(JSON.parse(tokJson.toString("utf8")), JSON.parse(tokConfig.toString("utf8")));
    const session = await ort.InferenceSession.create(model, { graphOptimizationLevel: "all" });
    return { ort, session, tokenizer };
  })().catch((err) => {
    loading = null; // try again on the next scan
    throw err;
  });
  return loading;
}

/** Token ids without the <s> … </s> markers the tokenizer adds. */
function idsOf(tok: Tokenizer, text: string): number[] {
  const ids = tok.encode(text).ids;
  return ids.slice(1, -1);
}

async function score(m: Loaded, ids: number[]): Promise<number> {
  const BOS = 0;
  const EOS = 2;
  const all = [BOS, ...ids.slice(0, MAX_TOKENS), EOS];
  const n = all.length;
  const out = await m.session.run({
    input_ids: new m.ort.Tensor("int64", BigInt64Array.from(all, BigInt), [1, n]),
    attention_mask: new m.ort.Tensor("int64", new BigInt64Array(n).fill(BigInt(1)), [1, n]),
  });
  const logits = out.logits.data as Float32Array;
  const human = logits[1 - AI_LABEL];
  const ai = logits[AI_LABEL];
  return 1 / (1 + Math.exp(human - ai));
}

/**
 * Scores the text in windows of whole sentences that fill the model's 512-token context.
 * Whole-context windows matter: the classifier reads style across many sentences, and on our
 * tests short snippets pushed human text towards "AI". The document score is the
 * token-weighted mean of the windows, so a half-AI, half-human document lands near 50%.
 */
export async function runClassifier(text: string, segs: Segment[], signal?: AbortSignal): Promise<ClassifierResult | null> {
  if (!segs.length || wordsOf(segs.map((s) => s.text).join(" ")).length < 15) return null;
  const m = await load();
  signal?.throwIfAborted();

  // Token counts per sentence, used to pack windows (the leading space adds about one).
  const ids = segs.map((s) => idsOf(m.tokenizer, ` ${s.text}`));
  // Each window is a run of whole sentences [from, to). A single over-long sentence is cut.
  const windows: { from: number; to: number }[] = [];
  let from = 0;
  let len = 0;
  for (let i = 0; i < segs.length; i++) {
    const n = ids[i].length + 1;
    if (len + n > MAX_TOKENS && i > from) {
      windows.push({ from, to: i });
      from = i;
      len = 0;
    }
    len += n;
  }
  windows.push({ from, to: segs.length });

  const results: { from: number; to: number; own: number; p: number; tokens: number }[] = [];
  for (let w = 0; w < windows.length; w++) {
    signal?.throwIfAborted();
    const { from: a, to: b } = windows[w];
    let start = a;
    let tokens = ids.slice(a, b).reduce((n, x) => n + x.length + 1, 0);
    // A short last window reads earlier sentences too, for context; it still only owns its own.
    if (w > 0 && w === windows.length - 1) {
      while (start > 0 && tokens < MIN_TAIL_TOKENS && tokens + ids[start - 1].length + 1 <= MAX_TOKENS) {
        start--;
        tokens += ids[start].length + 1;
      }
    }
    // Encode the user's own text for the window, so spacing and line breaks read as written.
    const joined = idsOf(m.tokenizer, text.slice(segs[start].start, segs[b - 1].end));
    const own = ids.slice(a, b).reduce((n, x) => n + x.length, 0);
    results.push({ from: a, to: b, own, p: await score(m, joined), tokens });
  }

  const total = results.reduce((n, r) => n + r.own, 0) || 1;
  const p = results.reduce((n, r) => n + r.p * r.own, 0) / total;
  const sentenceP = new Map<number, number>();
  for (const r of results) for (let i = r.from; i < r.to; i++) sentenceP.set(i, r.p);
  return { p, sentenceP, windows: results.length };
}
