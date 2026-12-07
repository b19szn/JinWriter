// Meaning protection for the humanizer.
//
// Before text goes to the model, everything that must never change is swapped for a numbered
// placeholder: citations, direct quotes, URLs and DOIs, formulas, code and statistical results.
// After the rewrite, each placeholder must come back exactly once or the rewrite is rejected.
// Every number in the text must also survive unchanged.

const PATTERNS: RegExp[] = [
  // URLs, DOIs, e-mail addresses
  /\b(?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,;:!?"'”’]/g,
  /\bdoi:\s*[^\s"<>]+[^\s"<>.,;]|\b10\.\d{4,9}\/[^\s"<>]+[^\s"<>.,;]/gi,
  /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g,
  // LaTeX math and inline code
  /\$\$[\s\S]{1,2000}?\$\$|\$[^$\n]{1,300}\$|\\\([\s\S]{1,500}?\\\)|\\\[[\s\S]{1,2000}?\\\]/g,
  /`[^`\n]{1,300}`/g,
  // Direct quotations (must stay verbatim)
  /“[^”\n]{2,600}”|"[^"\n]{2,600}"/g,
  // Narrative citations: Smith (2020), Smith and Lee (2020), Smith et al. (2020, p. 4)
  /\b[A-Z][\p{L}'’-]+(?:\s+(?:and|&)\s+[A-Z][\p{L}'’-]+)?(?:\s+et\s+al\.?)?\s+\((?:1[5-9]|20)\d{2}[a-z]?(?:,\s*(?:pp?\.|para\.)\s*[\d–-]+)?\)/gu,
  // Parenthetical author-year citations: (Smith, 2020; Lee & Park, 2019a)
  /\((?=[^()]*\p{Lu})(?=[^()]*\b(?:1[5-9]|20)\d{2}[a-z]?\b|[^()]*\bn\.d\.)[^()]{2,300}\)/gu,
  // Numeric citations and intervals: [12], [3, 7–9], [1.2, 3.4]
  /\[\s*\d+(?:\s*[,–-]\s*\d+)*\s*\]/g,
  /\[\s*-?\d+(?:\.\d+)?\s*[,;–-]\s*-?\d+(?:\.\d+)?\s*\]/g,
  // Statistical results: p < .001, t(48) = 2.31, F(2, 30) = 4.5, r = .45, n = 120, 95% CI
  /\b(?:p|t|F|r|R2|R²|χ2|χ²|z|d|β|b|SE|SD|SEM|M|Mdn|n|N|OR|RR|HR|df|U|W|H|η2|η²|ω2|ω²)\s*(?:\(\s*[\d.,\s]+\))?\s*[=<>≤≥]\s*[-−]?(?:\d{1,3}(?:,\d{3})+|\d*\.?\d+)(?:\s*[×x]\s*10[-−]?\d+)?/g,
  /\b\d{2}(?:\.\d+)?\s?%\s*(?:CI|confidence interval)\b/gi,
];

const PH = (n: number) => `[[P${n}]]`;
const PH_RE = /\[\[\s*P(\d+)\s*\]\]/g;

export interface Protected {
  masked: string;
  tokens: string[];
}

export function protect(text: string): Protected {
  const tokens: string[] = [];
  let masked = text;
  for (const re of PATTERNS) {
    masked = masked.replace(re, (m) => {
      // Never nest: skip matches that already contain a placeholder.
      if (/\[\[P\d+\]\]/.test(m)) return m;
      tokens.push(m);
      return PH(tokens.length);
    });
  }
  return { masked, tokens };
}

/** Puts the protected pieces back. Returns null unless every placeholder appears exactly once. */
export function restore(rewritten: string, tokens: string[]): string | null {
  const seen = new Array(tokens.length).fill(0);
  let bad = false;
  const out = rewritten.replace(PH_RE, (_, n) => {
    const i = Number(n) - 1;
    if (i < 0 || i >= tokens.length) {
      bad = true;
      return "";
    }
    seen[i]++;
    return tokens[i];
  });
  if (bad || seen.some((c) => c !== 1)) return null;
  return out;
}

/** The numbers in a text, normalised (thousands separators removed), as a sorted list. */
export function numbersOf(text: string): string[] {
  return (text.replace(PH_RE, " ").match(/\d+(?:[.,]\d+)*/g) ?? [])
    .map((n) => (/^\d{1,3}(?:,\d{3})+$/.test(n) ? n.replace(/,/g, "") : n))
    .sort();
}

export const sameNumbers = (a: string, b: string) => {
  const x = numbersOf(a);
  const y = numbersOf(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};
