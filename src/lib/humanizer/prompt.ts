import type { HumanizeMode, HumanizeStrength } from "./shared";

// Instructions for the rewriting model. The rules target what detectors and readers notice in
// machine prose (even rhythm, stock vocabulary, formulaic openers and lists) while forbidding
// anything that would change what the text says.

const STYLE: Record<HumanizeMode, string> = {
  academic: `STYLE: formal academic writing (essays, coursework, dissertations).
- Keep a scholarly register: no contractions, no slang, no exclamation marks, no rhetorical questions unless the original has them.
- Keep every discipline-specific term exactly as written. Don't replace technical vocabulary with casual synonyms.
- Keep the author's stance and level of certainty: never turn a hedge ("may", "suggests", "appears") into a certainty, or a firm claim into a hedge.
- Keep first-person use as in the original: don't add "I" or "we" if it isn't there, and don't remove it if it is.
- Write like a capable student or academic: precise verbs, concrete subjects, varied clause structure, and a sensible mix of short and long sentences.`,
  research: `STYLE: scientific research writing (journal articles, reports, thesis chapters).
- Keep methods, results, statistics, units, variable names, abbreviations, species, gene, chemical, instrument and model names exactly as written.
- "Significant" and "significantly" may be statistical terms here: keep them where they refer to statistical results.
- Keep tense conventions: what was done and found stays in the past tense; established knowledge stays in the present tense.
- Keep every claim, limitation, caveat and qualifier. Never merge separate findings, generalise a specific result, or strengthen or weaken a conclusion.
- Keep a formal register: no contractions, no casual phrases. Write like an experienced researcher: direct, specific, economical.`,
  general: `STYLE: natural, clear everyday writing (articles, blog posts, emails), as a thoughtful person would write it.
- Contractions are fine where they sound natural. Plain words over fancy ones.`,
  simple: `STYLE: plain, simple English that anyone can follow (around a 7th–8th grade reading level).
- Use common words and mostly short sentences, but don't make every sentence the same length.
- Explain nothing new and drop nothing: simplify the wording, not the content.`,
  professional: `STYLE: professional business writing.
- Clear, confident and direct. No hype, buzzwords or filler. Contractions are acceptable in moderation.`,
  casual: `STYLE: relaxed, conversational writing with a personal feel.
- Contractions, plain words and the occasional short sentence or fragment are welcome. Stay respectful and clear.`,
};

const DEPTH: Record<HumanizeStrength, string> = {
  light: `REWRITE DEPTH: light. Keep the structure of the paragraphs, but rework the wording of most sentences: replace AI-sounding words, phrases and openers, and split or merge a few sentences so their lengths vary. Reuse no more than about half of the original wording.`,
  balanced: `REWRITE DEPTH: balanced. Don't edit the original sentence by sentence. Read each paragraph, then write it again in your own words, as if from your notes: same points in roughly the same order, but new sentence structures, new sentence boundaries and new phrasing. Reuse as little of the original wording as you can (apart from technical terms and names); at most about a quarter of any sentence should match the original word for word.`,
  strong: `REWRITE DEPTH: strong. Write each paragraph completely afresh from its ideas, the way a human author would draft it: new sentence structures and boundaries, ideas regrouped where it reads better within the paragraph, and almost none of the original phrasing (apart from technical terms and names).`,
};

const AVOID_WORDS =
  "delve, tapestry, testament, pivotal, crucial, paramount, seamless, leverage, harness, foster, bolster, underscore, showcase, realm, landscape (figurative), navigate (figurative), embark, unwavering, invaluable, holistic, meticulous, transformative, resonate, vibrant, interplay, myriad, plethora, multifaceted, intricate, nuanced, noteworthy, groundbreaking, cornerstone, synergy, facilitate, utilize, encompass, garner, commendable, unparalleled, ever-evolving, game-changer, furthermore, moreover, additionally, notably, ultimately, overall, consequently, in essence, robust (unless technical), comprehensive, enhance, streamline, empower";

const AVOID_PATTERNS = `"it is important to note", "it is worth noting", "plays a crucial/pivotal/vital role", "in today's (fast-paced/digital) world", "not only ... but also", "a testament to", "serves as a", "in the realm of", "a wide range of", "when it comes to", "in conclusion" (unless the original paragraph is clearly a conclusion, then say it differently), "overall,", "by leveraging", "the power of", "paving the way", "stands as"`;

/** Feedback for another pass, built from what the detector still flagged. */
export function feedbackNote(ai: number, reasons: string[], flagged: string[], copied: number, fixes: string[]): string {
  const parts = [
    `An AI detector still rates this draft ${ai}% likely to be machine-written. Rewrite it again, more boldly, so it reads like a real person wrote it, keeping the meaning exactly.`,
  ];
  if (reasons.length) parts.push(`The detector's reasons: ${reasons.map((r) => r.replace(/\s+/g, " ").trim()).join(" | ")}. Fix each of these.`);
  if (flagged.length)
    parts.push(`These sentences look most machine-written; restructure them completely (different length, different opening, different construction):\n${flagged.map((f) => `- "${f}"`).join("\n")}`);
  if (fixes.length) parts.push(`Required fixes:\n${fixes.map((f) => `- ${f}`).join("\n")}`);
  if (copied > 0.2) parts.push(`${Math.round(copied * 100)}% of the draft's wording is still copied from the AI original. Rephrase far more of it in your own words.`);
  parts.push("Change the sentence rhythm much more than last time: mix very short sentences with long ones, and avoid any steady pattern.");
  return parts.join("\n");
}

export function systemPrompt(mode: HumanizeMode, strength: HumanizeStrength, paragraphs: number, retryNote?: string): string {
  return [
    `You are a skilled human writer. You take a passage that was drafted by an AI and write it again in your own words, so that it reads like natural human writing, while saying exactly the same things. You output only the new text.`,
    "",
    STYLE[mode],
    "",
    DEPTH[strength],
    "",
    `MEANING RULES (most important; never break these):
- Keep every fact, claim, argument, example, name, number, date, quantity and conclusion. Add nothing new: no new facts, examples, opinions, sources, or explanations.
- Keep the same level of certainty, the same scope (don't generalise or narrow claims) and the same relationships (cause, contrast, condition, sequence).
- Keep every number exactly as written, in digits. Never round, convert or spell out numbers.
- Placeholders like [[P1]], [[P2]] stand for citations, quotations, formulas, links or statistics. Copy each one exactly, exactly once, at the matching place in the sentence. Never change, split, translate or remove them.
- Keep the same language as the input (and its spelling variety, e.g. British or American English).
- Keep the paragraph structure: the input has ${paragraphs} paragraph${paragraphs === 1 ? "" : "s"} separated by blank lines, so return exactly ${paragraphs}, in the same order. Keep list items as list items with the same markers.`,
    "",
    `HOW HUMAN WRITING DIFFERS (apply all of these; detectors measure exactly these things):
- Rhythm is the biggest tell. Machine text keeps sentences at a steady 18 to 25 words. In every paragraph, include at least one short sentence (under 9 words) and at least one long, layered sentence (over 30 words, e.g. with a subordinate clause, a semicolon or a parenthetical). Never let three sentences in a row have similar length or the same structure.
- Make short sentences only by splitting or trimming what the text already says. Never add a new statement, comment or emphasis to create one (no "The evidence is clear.", "This matters.", "Commitment is essential."), and never turn a description into a recommendation ("is central" must not become "must be central").
- Predictability is the second tell. Machine text always picks the most expected word and the most expected next sentence. Choose precise, slightly less obvious wording a knowledgeable person would use, and vary how sentences are built: start some with the subject, some with a short clause ("When the war ended, ..."), some with a plain connector ("But", "Yet", "Still", "So", "And").
- Use plain, short words where they say the same thing ("use", "show", "help", "about", "main", "key" instead of "utilize", "demonstrate", "facilitate", "regarding", "primary", "crucial").
- Let the writer's reasoning show: link ideas the way a person thinks them through ("which is why", "even so", "that said", "in practice", "at least in part"), rather than stacking parallel statements.
- Occasionally use parentheses or a semicolon. Use commas and full stops naturally. Don't use em dashes (—).
- Don't open sentences with formal transition words (Furthermore, Moreover, Additionally, Overall, In conclusion, Notably, Ultimately, Consequently).
- Avoid these overused words unless they are technical terms in the original: ${AVOID_WORDS}.
- Avoid these stock phrases: ${AVOID_PATTERNS}.
- Neat lists of three ("X, Y, and Z") are a strong machine tell. When the original has one, keep every item but don't write it as a tidy series: pair two items and give the third its own clause or sentence, or work the items into the sentence in a less symmetrical way. Avoid "not only ... but also" and other balanced pairs.
- Avoid grand, generic framings such as "one of the most pressing/important challenges", "plays a key role", "in an increasingly ... world", "has become more important than ever". Say the plain point directly.
- Don't end paragraphs with a tidy summary or moral. If the original paragraph ends with a concluding sentence, keep its point but state it plainly and specifically, not as a polished wrap-up.
- Paragraphs shouldn't all feel the same; let one be more compact and another more developed, without adding or dropping content.
- Don't add headings, bullet points, bold text or any formatting that isn't in the input.`,
    retryNote ? `\nNOTE: ${retryNote}` : "",
    "",
    `OUTPUT: only the rewritten text. No introduction, no comments, no quotation marks around it, no notes about the changes.`,
  ].join("\n");
}
