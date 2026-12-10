// The built-in detector: a calibrated stylometric model that needs no API.
//
// Language models write in a recognisable way: sentence lengths are unusually even (low
// "burstiness"), they reach for a stock vocabulary ("delve", "pivotal", "tapestry") and stock
// phrases ("it's important to note", "plays a crucial role"), they open sentences with formal
// transitions, use tidy rule-of-three lists, and avoid the slips, slang, asides and questions
// people leave in. Each signal below adds evidence (in log-odds) for or against AI, the total
// is turned into a probability, and every sentence gets its own score on top of the document's.

import { clamp, segment, sigmoid, wordsOf, type DetectorSignal, type Segment } from "./shared";

// ── Lexicons ────────────────────────────────────────────────────────────────

/** Words language models overuse, with how telling each one is. */
const AI_WORDS: Record<string, number> = {};
const addWords = (weight: number, list: string) => list.split(/\s+/).filter(Boolean).forEach((w) => (AI_WORDS[w] = weight));

addWords(1.0, `delve delves delved delving tapestry tapestries testament multifaceted intricate intricacies pivotal
  paramount seamless seamlessly leverage leverages leveraging leveraged harness harnessing bolster bolsters bolstering
  underscore underscores underscoring underscored showcase showcases showcasing realm realms embark embarking unwavering
  invaluable holistic meticulous meticulously transformative resonate resonates resonating vibrant interplay myriad
  plethora commendable noteworthy groundbreaking beacon cornerstone synergy synergies encompass encompasses encompassing
  garner garnered nestled bustling enigmatic symphony unparalleled unleash unleashing unlock unlocking navigate
  navigating navigates ever-evolving ever-changing cutting-edge game-changer game-changing elevate elevates elevating
  empower empowers empowering empowerment foster fosters fostering fostered streamline streamlines streamlining
  revolutionize revolutionizing revolutionise captivating enduring indelible profound profoundly nuanced nuances
  intricately interconnected landscape landscapes paving paves spearheading spearhead robust insightful
  thought-provoking compelling dynamic dynamics journey endeavor endeavors endeavour endeavours meticulousness
  crucial crucially vital pivotal moreover furthermore additionally notably visionary charismatic revered
  galvanize galvanized galvanizing galvanise galvanised culminating culminated culminate monumental iconic
  indomitable tireless tirelessly steadfast unyielding enduring trailblazing trailblazer luminary towering
  illustrious instrumental exemplary exemplifies exemplify epitomizes epitome embodies embodied hallmark
  catalyst catalyzed reverberate reverberates resilience perseverance unprecedented`);

addWords(0.6, `legacy landmark historic remarkable remarkably notable renowned esteemed celebrated widely
  dedication lifelong relentless pursuit cherished inspiration inspiring countless`);

addWords(0.45, `comprehensive significant significantly enhance enhances enhancing enhanced essential essentially
  ultimately consequently overall utilize utilizes utilizing utilization facilitate facilitates facilitating ensure
  ensuring ensures various numerous key innovative innovation optimize optimizing optimal efficient efficiently
  effectively seamless potential potentially inherent inherently intrinsic diverse diversity integral integrate
  integrating implementation strategies strategic framework approach approaches aspects aspect realm valuable
  importantly thereby thus hence albeit akin`);

/** Phrases that are close to a language-model signature. Weight = evidence per hit. */
const AI_PHRASES: [RegExp, number][] = [
  [/\bit(?:'|’)?s (?:important|worth|crucial|essential|vital) (?:to )?(?:note|remember|consider|mention|recogni[sz]e|understand)/gi, 1.6],
  [/\bit is (?:important|essential|crucial|vital|worth noting|imperative) (?:to|that)\b/gi, 1.3],
  [/\bin today(?:'|’)s (?:fast-paced|digital|modern|ever|rapidly|interconnected|world|society|age)/gi, 1.8],
  [/\bplays? (?:a|an) (?:crucial|pivotal|vital|key|significant|important|essential|central|integral) role\b/gi, 1.5],
  [/\b(?:in conclusion|to conclude|in summary|to summari[sz]e|all in all|overall),/gi, 1.0],
  [/\bnot only\b[^.!?]{1,80}\bbut also\b/gi, 0.9],
  [/\bwhether you(?:'|’)re\b/gi, 1.0],
  [/\blet(?:'|’)s (?:dive|delve|explore|take a (?:closer )?look|break (?:it|this) down)/gi, 1.6],
  [/\bdive (?:deep(?:er)? )?into\b/gi, 1.0],
  [/\ba testament to\b/gi, 1.6],
  [/\bnavigat(?:e|ing|es) the (?:complexities|landscape|world|challenges|intricacies)/gi, 1.6],
  [/\b(?:rich|vibrant|intricate|complex) tapestry\b/gi, 2.0],
  [/\bin the (?:realm|world|landscape|sphere) of\b/gi, 1.1],
  [/\b(?:serves|stands) as (?:a|an)\b/gi, 0.9],
  [/\ba (?:wide|broad|diverse|vast) (?:range|array|variety|spectrum) of\b/gi, 0.8],
  [/\ba myriad of\b|\ba plethora of\b/gi, 1.4],
  [/\bthe (?:key|secret) (?:lies|is) in\b/gi, 1.0],
  [/\b(?:unlock|unleash|harness) (?:the|your) (?:full )?(?:power|potential)/gi, 1.6],
  [/\bthe (?:power|potential|importance|significance) of\b/gi, 0.5],
  [/\bpav(?:e|es|ing) the way\b/gi, 1.2],
  [/\bin an (?:era|age|world) (?:of|where)\b/gi, 1.2],
  [/\bcontinues? to (?:evolve|shape|grow|thrive|redefine)\b/gi, 0.9],
  [/\bkey takeaways?\b/gi, 1.2],
  [/\b(?:i hope this (?:helps|email finds)|feel free to|don(?:'|’)t hesitate to|happy to help|let me know if)\b/gi, 1.4],
  [/\bas an ai\b|\bas a language model\b/gi, 4.0],
  [/\b(?:here(?:'|’)s|here is) (?:a|an|the) (?:breakdown|overview|summary|quick|step|detailed|comprehensive)/gi, 1.5],
  [/\b(?:remember|keep in mind),? (?:that|to)\b/gi, 0.6],
  [/\bembark(?:s|ed|ing)? on\b/gi, 1.2],
  [/\bfoster(?:s|ing)? (?:a|an) (?:sense|culture|environment)\b/gi, 1.3],
  [/\bby (?:doing so|leveraging|harnessing|embracing|understanding)\b/gi, 0.9],
  [/\b(?:on the other hand|that being said|with that (?:said|in mind)|in essence|at its core)\b/gi, 0.7],
  [/\bstrik(?:e|es|ing) a (?:delicate )?balance\b/gi, 1.2],
  [/\bever-(?:evolving|changing|growing|expanding)\b/gi, 1.1],
  [/\b(?:offers|provides) (?:a|an) (?:unique|valuable|comprehensive|deeper) (?:insight|opportunity|perspective|understanding)/gi, 1.2],
  [/\b(?:crucial|essential|vital|important) (?:for|to) (?:ensure|ensuring|maintain|achieve)/gi, 0.9],
  [/\bembrac(?:e|es|ing) (?:the|a|this)\b/gi, 0.7],
  // A trailing participle clause that sums up the sentence: one of the most common LLM sentence shapes.
  [/, (?:leaving|culminating|highlighting|underscoring|reflecting|ensuring|cementing|solidifying|marking|paving|showcasing|demonstrating|making|signaling|signalling|shaping|earning|securing) (?:behind |in |it |him |her |them )?(?:a|an|the|its|his|her|their|it|him|them|as)\b/gi, 1.3],
  [/\b(?:an? )?(?:enduring|lasting|indelible|profound|rich|remarkable) (?:legacy|impact|mark|influence)\b/gi, 1.5],
  [/\bwidely (?:revered|regarded|recognized|recognised|considered|celebrated|acclaimed|hailed)\b/gi, 1.4],
  [/\b(?:revered|regarded|celebrated|hailed|remembered) as (?:the|a|an|one)\b/gi, 0.9],
  [/\bunder the banner of\b|\btook on the (?:monumental|daunting|formidable) task\b|\bstands? the test of time\b/gi, 1.5],
  [/\b(?:courage|resilience|perseverance|determination|dedication|integrity|compassion|vision), (?:\w+, )?and (?:courage|resilience|perseverance|determination|dedication|integrity|compassion|vision|patriotism|hope|unity)\b/gi, 1.4],
  [/\b(?:lifelong|tireless|relentless|unwavering) (?:struggle|dedication|commitment|pursuit|efforts?)\b/gi, 1.2],
];

const TRANSITION_START =
  /^(?:additionally|furthermore|moreover|however|overall|ultimately|consequently|in addition|as a result|in conclusion|notably|importantly|similarly|likewise|conversely|nevertheless|nonetheless|therefore|thus|hence|in contrast|on the other hand|first(?:ly)?|second(?:ly)?|third(?:ly)?|finally|lastly|in summary|to summari[sz]e|by contrast|in essence|indeed|equally)\b/i;

/** Casual words, slang and filler that models rarely produce unprompted. */
const INFORMAL =
  /\b(?:lol|lmao|lmfao|rofl|haha+|hehe|tbh|idk|imo|imho|btw|omg|wtf|smh|ngl|fr|gonna|wanna|gotta|kinda|sorta|dunno|yeah|yep|nope|yup|ok|okay|ugh|meh|damn|dang|hmm+|huh|wow|stuff|guy|guys|dude|bro|cool|awesome|super|pretty much|literally|basically|honestly|anyway|anyways|like,|y'all|ain't|cuz|coz|tho|thru|u|ur|pls|plz|thx)\b/gi;

/** Common contractions written without the apostrophe: a strong sign of a person typing. */
const SLOPPY = /\b(?:dont|cant|wont|didnt|doesnt|isnt|wasnt|arent|werent|im|ive|youre|theyre|thats|whats|wouldnt|couldnt|shouldnt|hasnt|havent|lets go)\b/gi;

const CONTRACTION = /\b\w+(?:'|’)(?:t|s|re|ve|ll|d|m)\b/gi;
const FIRST_PERSON = /\b(?:i|me|my|mine|myself)\b/gi;
const HIDDEN = /[​-‍⁠﻿ ­⁡-⁤᠎]/g;

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const stdev = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};
const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "–");
const per100 = (n: number, words: number) => (words ? (n * 100) / words : 0);

function vocabScore(words: string[]): { score: number; hits: string[] } {
  let score = 0;
  const hits: string[] = [];
  for (const w of words) {
    const weight = AI_WORDS[w.toLowerCase()];
    if (weight) {
      score += weight;
      if (weight >= 1) hits.push(w.toLowerCase());
    }
  }
  return { score, hits };
}

function phraseScore(text: string): { score: number; hits: string[] } {
  let score = 0;
  const hits: string[] = [];
  for (const [re, weight] of AI_PHRASES) {
    const found = text.match(re);
    if (found) {
      score += weight * found.length;
      hits.push(...found.map((f) => f.toLowerCase().replace(/^,\s*|,$/g, "")));
    }
  }
  return { score, hits };
}

/** "X, Y, and Z" lists: the rule of three models lean on. */
export const TRIPLET = /\b[\w-]+(?: [\w-]+){0,3}, [\w-]+(?: [\w-]+){0,3},? and [\w-]+/gi;

export interface StylometryResult {
  /** 0–1 AI probability for the whole text. */
  p: number;
  signals: DetectorSignal[];
  segments: Segment[];
  /** 0–1 AI probability for each segment. */
  sentenceP: number[];
  hiddenChars: number;
}

export function analyzeStylometry(raw: string): StylometryResult {
  const hiddenChars = count(raw, HIDDEN);
  const text = raw.replace(HIDDEN, "");
  const segs = segment(raw);
  const allWords = wordsOf(text);
  const W = allWords.length;
  const signals: DetectorSignal[] = [];
  let z = -0.35; // prior: lean slightly human until the evidence says otherwise

  const add = (id: string, label: string, value: string, contribution: number, detail: string) => {
    z += contribution;
    signals.push({
      id,
      label,
      value,
      direction: contribution > 0.15 ? "ai" : contribution < -0.15 ? "human" : "neutral",
      strength: clamp(Math.abs(contribution) / 2, 0, 1),
      detail,
    });
  };

  const sentWords = segs.map((s) => wordsOf(s.text).length).filter((n) => n > 0);
  const prose = sentWords.filter((n) => n >= 3); // ignore headings and fragments for rhythm stats

  // 1. Burstiness: humans mix short and long sentences, models keep them even.
  if (prose.length >= 4) {
    const cv = stdev(prose) / (mean(prose) || 1);
    add(
      "burstiness",
      "Burstiness (sentence-length variation)",
      fmt(cv),
      // Few sentences make the spread noisy, so it counts for less.
      clamp((0.45 - cv) * 5.5, -1.8, 1.6) * clamp((prose.length - 2) / 6, 0.4, 1),
      cv < 0.35
        ? "Sentences are unusually uniform in length, a hallmark of machine-generated text."
        : cv > 0.6
          ? "Sentence lengths swing widely, the way people naturally write."
          : "Sentence-length variation is in the normal range."
    );
  }

  // 2. Average sentence length: models settle around 18–26 words.
  if (prose.length >= 3) {
    const m = mean(prose);
    const c = m >= 16 && m <= 28 ? 0.35 : m < 10 ? -0.6 : m > 34 ? -0.7 : 0;
    add("length", "Average sentence length", `${fmt(m, 1)} words`, c,
      c > 0 ? "Sentence length sits in the band language models favour."
        : m < 10 ? "Short, clipped sentences are typical of human writing."
        : c < 0 ? "Very long, complex sentences, which language models rarely produce." : "Neutral.");
  }

  // 3. Model vocabulary.
  const vocab = vocabScore(allWords);
  const vd = per100(vocab.score, W);
  const uniqueHits = [...new Set(vocab.hits)];
  add("vocabulary", "AI-typical vocabulary", `${fmt(vd, 1)} per 100 words`, clamp(1.6 * Math.log1p(vd) - 0.8, -0.45, 2.6),
    uniqueHits.length ? `Found: ${uniqueHits.slice(0, 8).join(", ")}${uniqueHits.length > 8 ? "…" : ""}.` : "Little of the vocabulary models overuse.");

  // 4. Stock phrases.
  const phrases = phraseScore(text);
  const pd = per100(phrases.score, W);
  add("phrases", "Formulaic AI phrases", `${phrases.hits.length} found`, clamp(2.0 * Math.log1p(pd * 1.6) - 0.15, -0.15, 2.8),
    phrases.hits.length ? `e.g. “${[...new Set(phrases.hits)].slice(0, 4).join("”, “")}”.` : "No signature phrases found.");

  // Models almost never write 80+ words without any of their stock vocabulary or phrases.
  if (W >= 80 && vd < 0.3 && phrases.score === 0) {
    add("plain", "Plain, unembellished wording", "no AI vocabulary", -0.8,
      "Not a single word or phrase from the AI stock vocabulary, which is rare in generated text.");
  }

  // 5. Transition-word sentence openers.
  if (segs.length >= 3) {
    const t = segs.filter((s) => TRANSITION_START.test(s.text.replace(/^[\W_]+/, ""))).length / segs.length;
    add("transitions", "Transition-word openers", `${Math.round(t * 100)}% of sentences`, clamp((t - 0.08) * 6, -0.1, 1.6),
      t > 0.18 ? "Many sentences open with “Furthermore”, “Additionally”, “Overall”… a strong model habit." : "Transition openers are at a natural level.");
  }

  // 6. Informal language, slang and typing slips.
  const informal = count(text, INFORMAL) + 2 * count(text, SLOPPY) + count(text, /(?:!!|\?\?|\?!|\.\.\.(?!\.)|…)/g)
    + count(text, /(?:^|[.!?]\s+)[a-z]/g) + count(text, /\bi\b(?!\.)/g) * 2 + count(text, / {2,}\S| ,|,\S(?!\d)/g);
  const id = per100(informal, W);
  add("informal", "Informal language & typing slips", `${fmt(id, 1)} per 100 words`, -clamp(1.6 * Math.log1p(id * 0.9), 0, 2.6),
    informal ? "Slang, casual fillers, lowercase starts or typos: things people leave in and models don't." : "Text is completely polished, with no slips or casual language.");

  // 7. Contractions and first person: present in most natural writing.
  const cd = per100(count(text, CONTRACTION), W);
  const fp = per100(count(text, FIRST_PERSON), W);
  add("voice", "Personal voice (contractions, “I”)", `${fmt(cd, 1)} / ${fmt(fp, 1)} per 100 words`,
    cd + fp < 0.3 && W > 120 ? 0.35 : -clamp(0.35 * cd + 0.25 * fp, 0, 1.4),
    cd + fp < 0.3 ? "No contractions or first-person voice, typical of generated, impersonal prose." : "Natural personal voice and contractions.");

  // 8. Questions and exclamations.
  if (segs.length >= 4) {
    const q = segs.filter((s) => /[?!]["'”’)]*$/.test(s.text)).length / segs.length;
    add("questions", "Questions & exclamations", `${Math.round(q * 100)}% of sentences`, -clamp(q * 3, 0, 1),
      q > 0.1 ? "Rhetorical variety (questions, exclamations) reads human." : "Almost entirely declarative statements.");
  }

  // 9. Em dashes: a well-known modern-LLM tic.
  // Only dashes between words: "1920 – 1975" is a range, not a stylistic dash.
  const ed = per100(count(text, /(?<=[A-Za-z]) ?— ?(?=[A-Za-z])|(?<=[A-Za-z]) – (?=[A-Za-z])/g), W);
  if (ed > 0) add("dashes", "Em-dash usage", `${fmt(ed, 1)} per 100 words`, clamp(ed * 0.9, 0, 1.2),
    ed > 0.6 ? "Heavy em-dash use is a strong tell of recent chat models." : "Some em dashes.");

  // 10. Markdown scaffolding: bold lead-ins, headings, tidy bullets.
  const md = count(raw, /^\s*#{1,6} \S/gm) + count(raw, /\*\*[^*\n]{2,60}\*\*:?/g) + count(raw, /^\s*(?:[-*•]|\d+\.)\s+\*{0,2}[A-Z][^:\n]{1,40}:\*{0,2}/gm);
  if (md >= 2) add("structure", "Generated formatting", `${md} elements`, clamp(0.35 * md, 0, 1.4),
    "Bold lead-ins, headings and “Label: explanation” bullets are how chat assistants format answers.");

  // 11. Rule-of-three lists.
  if (segs.length >= 3) {
    const tr = count(text, TRIPLET) / segs.length;
    add("triplets", "Rule-of-three lists", `${fmt(tr, 2)} per sentence`, clamp((tr - 0.08) * 2.5, -0.2, 1),
      tr > 0.25 ? "Frequent “X, Y, and Z” triplets, a rhetorical habit of language models." : "List patterns look natural.");
  }

  // 12. Paragraph uniformity.
  const paraCount = new Set(segs.map((s) => s.paragraph)).size;
  if (paraCount >= 3) {
    const paraWords = [...Array(paraCount).keys()].map((p) => segs.filter((s) => s.paragraph === p).reduce((n, s) => n + wordsOf(s.text).length, 0)).filter((n) => n > 0);
    const pcv = stdev(paraWords) / (mean(paraWords) || 1);
    add("paragraphs", "Paragraph uniformity", fmt(pcv), clamp((0.4 - pcv) * 2.5, -0.6, 0.8),
      pcv < 0.3 ? "Paragraphs are near-identical in size, as generated text tends to be." : "Paragraph sizes vary naturally.");
  }

  // 13. Word length: models favour longer, Latinate words.
  if (W >= 40) {
    const wl = mean(allWords.map((w) => w.length));
    add("wordlength", "Average word length", `${fmt(wl, 2)} letters`, clamp((wl - 4.7) * 0.9, -0.7, 0.8),
      wl > 5.1 ? "Long, formal word choice typical of model prose." : wl < 4.4 ? "Short, plain words typical of people." : "Normal word length.");
  }

  // 14. Repetitive sentence openings.
  if (segs.length >= 6) {
    // Pronouns and articles ("He…", "The…") repeat naturally in human narratives too.
    const firsts = segs
      .map((s) => wordsOf(s.text)[0]?.toLowerCase())
      .filter((w): w is string => Boolean(w) && !/^(?:he|she|it|they|i|we|you|the|a|an|his|her|their)$/.test(w as string));
    const top = Math.max(...Object.values(firsts.reduce<Record<string, number>>((a, w) => ((a[w] = (a[w] ?? 0) + 1), a), {})));
    const share = top / firsts.length;
    if (share > 0.25) add("openers", "Repeated sentence openings", `${Math.round(share * 100)}% share`, clamp((share - 0.25) * 3, 0, 0.7),
      "Many sentences start with the same word.");
  }

  // 15. Concrete specifics (numbers, dates, names, quotes) read human, but only alongside a personal
  // voice: encyclopedic AI text (biographies, histories) is full of dates and names too.
  const fpPlural = per100(count(text, /\b(?:we|our|us)\b/gi), W);
  if (W >= 40 && (cd + fp + fpPlural >= 0.8 || informal > 0 || vd < 0.8)) {
    const specifics = count(text, /\b\d[\d,.:%]*\b/g) + count(text, /(?<=[a-z,] )[A-Z][a-z]+/g) * 0.5 + count(text, /["“][^"”]{2,80}["”]/g);
    const sd = per100(specifics, W);
    add("specifics", "Concrete specifics", `${fmt(sd, 1)} per 100 words`, -clamp((sd - 1.5) * 0.25, -0.3, 0.8),
      sd > 4 ? "Plenty of concrete numbers, names and quotations." : "Mostly abstract, general statements.");
  }

  // 16. Hidden characters: zero-width spaces and similar are left behind by some AI tools.
  if (hiddenChars > 0) {
    add("hidden", "Hidden watermark characters", `${hiddenChars} found`, clamp(1.8 + hiddenChars * 0.15, 0, 3.5),
      "Invisible Unicode characters (zero-width or narrow no-break spaces) were found. Some AI tools leave these as watermarks.");
  }

  // Short texts carry less evidence: shrink toward 50/50.
  const reliability = clamp(W / 150, 0.35, 1);
  const docZ = z * reliability;
  const p = sigmoid(docZ);

  // ── Per-sentence scores ──
  const avg = mean(prose) || 18;
  const sentenceP = segs.map((s) => {
    const words = wordsOf(s.text);
    const n = words.length;
    let local = 0;
    local += clamp(0.9 * vocabScore(words).score, 0, 2.2);
    local += clamp(1.2 * phraseScore(s.text).score, 0, 3);
    if (TRANSITION_START.test(s.text.replace(/^[\W_]+/, ""))) local += 0.8;
    local += 0.5 * count(s.text, /—/g);
    local += 0.5 * count(s.text, TRIPLET);
    local -= 1.2 * (count(s.text, INFORMAL) + 2 * count(s.text, SLOPPY) + count(s.text, /\bi\b|!!|\?\?|\.\.\.|…/g));
    local -= 0.35 * count(s.text, CONTRACTION);
    if (/[?!]["'”’)]*$/.test(s.text)) local -= 0.5;
    if (/^[a-z]/.test(s.text)) local -= 0.6;
    if (n < 6) local -= 0.5;
    else if (Math.abs(n - avg) / avg < 0.25 && n >= 14) local += 0.3;
    if (HIDDEN.test(s.text)) local += 1.5;
    HIDDEN.lastIndex = 0;
    return sigmoid(0.85 * docZ + local - 0.15);
  });

  return { p, signals, segments: segs, sentenceP, hiddenChars };
}

