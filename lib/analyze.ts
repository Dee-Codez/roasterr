import type { Burn, Flag, ResumeMeta, Severity, SubScores, Tone } from "./types";

export interface Analysis {
  score: number;
  grade: string;
  percentile: number;
  verdict: string;
  headline: string;
  subscores: SubScores;
  burns: Burn[];
  fixes: string[];
  flags: Flag[];
  scan: string[];
  meta: ResumeMeta;
}

/* ------------------------------------------------------------------ */
/* constants                                                          */
/* ------------------------------------------------------------------ */

const BUZZWORDS = [
  "team player",
  "detail-oriented",
  "detail oriented",
  "hard-working",
  "hard working",
  "passionate",
  "results-driven",
  "results driven",
  "go-getter",
  "self-starter",
  "dynamic",
  "synergy",
  "synergies",
  "leverage",
  "proactive",
  "rockstar",
  "ninja",
  "guru",
  "thought leader",
  "out of the box",
  "wear many hats",
  "fast-paced environment",
  "excellent communication skills",
  "strong communication skills",
  "problem solver",
  "best-in-class",
  "cutting-edge",
  "world-class",
  "innovative",
  "motivated",
  "dedicated",
  "versatile",
  "multitasker",
  "people person",
];

const CLICHES = [
  "passionate about",
  "aspiring",
  "seeking a challenging",
  "hit the ground running",
  "think outside the box",
  "go-to person",
  "proven track record",
  "extensive experience",
  "expert in",
  "results-driven",
  "detail-oriented",
  "team player",
  "self-starter",
  "dynamic",
  "synergy",
  "leverage",
];

const VAGUE = [
  "proven track record",
  "extensive experience",
  "expert in",
  "world-class",
  "cutting-edge",
  "best-in-class",
  "unparalleled",
  "visionary",
  "results-driven",
];

const VAGUE_EXTRA = [
  "various",
  "multiple",
  "several",
  "numerous",
  "a number of",
  "significantly",
  "substantially",
];

const WEAK_VERBS = [
  "responsible for",
  "helped",
  "assisted",
  "worked on",
  "involved in",
  "participated in",
  "duties included",
  "tasked with",
  "contributed to",
  "supported",
  "handled",
];

const FILLER_SKILLS = [
  "microsoft word",
  "ms word",
  "microsoft office",
  "ms office",
  "powerpoint",
  "typing",
  "data entry",
  "google docs",
];

const ACTION_VERBS = new Set([
  "led",
  "built",
  "shipped",
  "launched",
  "designed",
  "drove",
  "increased",
  "reduced",
  "cut",
  "grew",
  "delivered",
  "created",
  "owned",
  "scaled",
  "migrated",
  "automated",
  "negotiated",
  "hired",
  "mentored",
  "rebuilt",
  "architected",
  "streamlined",
  "accelerated",
  "generated",
  "saved",
  "won",
  "closed",
  "improved",
  "transformed",
  "founded",
]);

const VERB_STARTS = new Set([
  ...ACTION_VERBS,
  "managed",
  "assisted",
  "worked",
  "helped",
  "supported",
  "coordinated",
  "handled",
  "oversaw",
  "responsible",
  "tasked",
  "involved",
  "participated",
  "contributed",
  "maintained",
  "analyzed",
  "wrote",
  "produced",
  "conducted",
  "performed",
  "reported",
  "planned",
  "organized",
  "implemented",
  "developed",
  "provided",
  "served",
  "acted",
  "collaborated",
]);

const STOPWORDS = new Set([
  "about",
  "after",
  "again",
  "against",
  "because",
  "before",
  "being",
  "between",
  "could",
  "during",
  "every",
  "first",
  "found",
  "great",
  "their",
  "there",
  "these",
  "thing",
  "think",
  "those",
  "through",
  "under",
  "using",
  "which",
  "while",
  "where",
  "would",
  "years",
  "company",
  "worked",
  "working",
  "helped",
  "assisted",
  "including",
  "multiple",
  "various",
  "within",
  "without",
  "across",
  "other",
]);

const HEADING_RE =
  /^(summary|profile|objective|about|experience|work experience|professional experience|employment|employment history|education|skills|technical skills|core skills|projects?|certifications?|awards?|honors?|publications?|languages?|interests?|volunteer|leadership|activities|references)\b/i;

const BULLET_RE = /^\s*[•▪◦‣·*\-–—]\s+/;

/* ------------------------------------------------------------------ */
/* helpers                                                            */
/* ------------------------------------------------------------------ */

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function collapse(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n).replace(/\s+\S*$/, "") + "…";
}

function normalizeQuote(s: string): string {
  return collapse(s).replace(/^[•▪◦‣·*\-–—]\s*/, "");
}

function firstWord(s: string): string {
  return (s.match(/^[A-Za-z]+/)?.[0] ?? "").toLowerCase();
}

export function hasMetric(s: string): boolean {
  const cleaned = s
    .replace(/\b(19|20)\d{2}\b/g, " ")
    .replace(
      /\b(?:python|node(?:\.js)?|react|next(?:\.js)?|angular|vue|java|go|rust|ios|android|windows|ubuntu|debian|iso|http|tls|ssl|oauth|sha)\s*v?\d+(?:\.\d+)*\b/gi,
      " ",
    )
    .replace(/\bv\d+\.\d+(?:\.\d+)?\b/gi, " ");
  return /(\d+(?:\.\d+)?\s?%|[$€£₹]\s?\d|\b(?:USD|EUR|GBP|INR)\s*\d|\b\d{2,}\b|\b\d+\s*\+|\b\d+(?:\.\d+)?\s*(?:x|k|m|bn|ms|s|sec|secs|min|mins|hr|hrs|hour|hours|day|days|week|weeks|month|months|year|years|team|teams|engineers|devs|developers|people|users|clients|customers|projects|products|services|releases|countries|stores)\b|\b(?:million|billion|thousand)\b)/i.test(
    cleaned,
  );
}

function countOccurrences(text: string, term: string): number {
  return (text.match(new RegExp(escapeRe(term), "gi")) ?? []).length;
}

function findLine(lines: string[], re: RegExp): string {
  return lines.find((l) => re.test(l)) ?? "";
}

/* ------------------------------------------------------------------ */
/* parsing                                                            */
/* ------------------------------------------------------------------ */

function cleanHeading(line: string): string {
  return line
    .replace(/^[\s#*•\-–—]+/, "")
    .replace(/^(?:\d+|[ivx]+)[.)]\s+/i, "")
    .replace(/[:•]+$/g, "")
    .replace(/[:•]/g, "")
    .trim();
}

function parseSections(lines: string[]): Record<string, string[]> {
  const sections: Record<string, string[]> = { header: [] };
  let current = "header";
  for (const line of lines) {
    const clean = cleanHeading(line);
    if (clean.length < 40 && HEADING_RE.test(clean)) {
      current = clean.toLowerCase().replace(/\s+/g, " ");
      sections[current] ??= [];
      continue;
    }
    (sections[current] ??= []).push(line);
  }
  return sections;
}

function collectBullets(lines: string[]): { text: string; section: string }[] {
  const out: { text: string; section: string }[] = [];
  let section = "header";
  let lastWasRole = false;
  let lastWasBullet = false;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    const heading = cleanHeading(line);
    if (heading.length < 40 && HEADING_RE.test(heading)) {
      section = heading.toLowerCase();
      lastWasRole = false;
      lastWasBullet = false;
      continue;
    }

    if (BULLET_RE.test(raw)) {
      out.push({ text: line.replace(BULLET_RE, "").trim(), section });
      lastWasRole = false;
      lastWasBullet = true;
      continue;
    }

    if (!/experience|employment/.test(section)) {
      lastWasBullet = false;
      continue;
    }

    const looksLikeRole = /\|/.test(line) || /\b(19|20)\d{2}\b/.test(line);
    if (looksLikeRole) {
      lastWasRole = true;
      lastWasBullet = false;
      continue;
    }

    const startsVerb = VERB_STARTS.has(firstWord(line));
    if (
      lastWasBullet &&
      out.length > 0 &&
      !startsVerb &&
      (!/^[A-Z]/.test(line) || line.length <= 55)
    ) {
      out[out.length - 1].text = `${out[out.length - 1].text} ${line}`;
      continue;
    }

    if (line.length > 55 || startsVerb || lastWasRole) {
      out.push({ text: line, section });
      lastWasRole = false;
      lastWasBullet = true;
    }
  }

  return out;
}

/* ------------------------------------------------------------------ */
/* copy                                                               */
/* ------------------------------------------------------------------ */

type Ctx = { w?: string; q?: string; n?: number; v?: string; c?: string };

const T: Record<string, ((c: Ctx) => string)[]> = {
  buzzword: [
    (c) => `"${c.w}" is a mood, not a skill.`,
    (c) =>
      `You wrote "${c.w}". So did four thousand other resumes this week. Yours is the one we remember, and not fondly.`,
    (c) =>
      `"${c.w}" — congratulations, you have described the personality of a LinkedIn banner.`,
  ],
  metrics: [
    () => `This line tells us what you did. It doesn't tell us whether it worked.`,
    () =>
      `Not a single number in this bullet. You either didn't measure the impact or you're hoping nobody asks.`,
    () =>
      `This bullet is a diary entry with a job title. What actually changed because you were there?`,
  ],
  weak: [
    (c) => `"${c.v}" is a placeholder for a verb.`,
    (c) => `"${c.v}" is what people write when they've forgotten what they actually did.`,
    (c) => `"${c.v}" — the official verb of people who were technically present.`,
  ],
  summary: [
    () => `This summary could be stapled to any resume in the building.`,
    () =>
      `"Passionate" and "results-driven" in one paragraph. Bold strategy. Zero information.`,
    () =>
      `This is a LinkedIn poem. It rhymes with every other LinkedIn poem, and it says nothing.`,
  ],
  skills: [
    (c) => `${c.n} skills. Ambitious.`,
    (c) =>
      `${c.n} skills listed. Nobody believes you're proficient in ${c.n} things, including you.`,
    (c) =>
      `You listed "${c.w}" as a skill. That's like listing "breathing" under technical proficiencies.`,
  ],
  filler: [
    (c) =>
      `You listed "${c.w}" as a skill. That's like listing "breathing" under technical proficiencies.`,
    (c) =>
      `"${c.w}" is not a skill, it's a prerequisite for using a computer.`,
    (c) =>
      `"${c.w}" on a resume in this economy. Brave.`,
  ],
  nosummary: [
    () => `No summary. The recruiter is now guessing what you want.`,
    () => `No summary at the top. Bold. We'll assume you're applying for "something".`,
    () => `No summary. You've handed us a resume and a riddle.`,
  ],
  references: [
    () => `"References available upon request" is the resume equivalent of "I have friends."`,
    () =>
      `References available upon request. Of course they are. Nobody assumed you'd bring them unprompted.`,
    () =>
      `"References available upon request." Great. We'll also need evidence you exist.`,
  ],
  first: [
    () => `Resumes don't use "I". The document already knows it's about you.`,
    () => `First person, present tense, zero self-awareness.`,
    () =>
      `The "I" is implied by the fact that we're reading your resume. Drop it and start with the verb.`,
  ],
  long: [
    (c) => `${c.n} words. Recruiters spend six seconds. You've written a hostage note.`,
    (c) => `${c.n} words. That's not a resume, that's a terms-of-service agreement.`,
    (c) =>
      `${c.n} words. Somewhere in there is a good resume, wearing a costume.`,
  ],
  short: [
    (c) => `${c.n} words. That's a caption, not a career.`,
    (c) => `${c.n} words. You've given us a haiku and asked for a salary.`,
    (c) => `${c.n} words. Even your resume is quiet-quitting.`,
  ],
  contact: [
    () => `No email or phone on the page. Are we supposed to summon you?`,
    () => `No contact details. Bold of you to assume we'd chase.`,
    () => `No email, no phone. This isn't a resume, it's a missing-person poster.`,
  ],
  caps: [
    () => `This line is shouting. We can hear you.`,
    () => `ALL CAPS doesn't make it true. It makes it loud.`,
    () => `THIS LINE IS SHOUTING. So is the void it's shouting into.`,
  ],
  emoji: [
    () => `Emojis in a resume. Confident.`,
    () => `The emoji is doing more work than the bullet.`,
    () =>
      `You put an emoji in a resume. Unless you're applying to be a birthday party, cut it.`,
  ],
  passive: [
    () => `The passive voice is hiding who did what.`,
    () => `Passive voice, active avoidance.`,
    () =>
      `This sentence has no subject because it's afraid of accountability.`,
  ],
  repeated: [
    (c) => `"${c.w}" appears ${c.n} times. We got it.`,
    (c) => `"${c.w}" appears ${c.n} times. Repetition is not emphasis, it's a tic.`,
    (c) =>
      `"${c.w}" ${c.n} times. By the fourth, we started rooting for the other words.`,
  ],
  cliche: [
    (c) => `"${c.c}" — a classic.`,
    (c) => `"${c.c}" is the phrase that launched a thousand identical resumes.`,
    (c) => `"${c.c}". You've said nothing, beautifully.`,
  ],
  vague: [
    (c) => `"${c.v}" without evidence is just a rumour.`,
    (c) => `"${c.v}" — impressive, if true, which we can't check.`,
    (c) => `"${c.v}". That's not a claim, that's a vibe.`,
  ],
  dates: [
    () => `No dates on the experience. Time is a construct, apparently.`,
    () => `No dates anywhere. We can't tell if this is a career or a rumour.`,
    () => `No dates. For all we know you worked at Google in 1842.`,
  ],
  noskills: [
    () => `No skills section. We'll guess.`,
    () => `No skills section. Either you have none or you're playing hard to get.`,
    () =>
      `No skills section. Bold to make us infer your entire value proposition.`,
  ],
  longbullet: [
    () => `This bullet is a paragraph wearing a bullet's clothes.`,
    () => `One bullet, three clauses, zero oxygen.`,
    () => `This isn't a bullet point, it's a short story with a bad ending.`,
  ],
  fallback: [
    () => `This line is technically English.`,
    () => `We read this three times and learned nothing.`,
    () => `This line exists. That's the nicest thing we can say about it.`,
  ],
  praise: [
    () => `This line is specific and measurable. We have nothing.`,
    () =>
      `A number, a result, and a verb that isn't "helped". We came to roast and left taking notes.`,
    () =>
      `This bullet is better than most of the resumes we read today. Congratulations, and get out.`,
  ],
};

const FIX: Record<string, (c: Ctx) => string> = {
  buzzword: (c) =>
    `Delete "${c.w}" and name the thing you actually did instead. If it can't be measured or demonstrated, it isn't a skill.`,
  metrics: () =>
    `Add the number: how many, how much, how fast, or by what percent. If you don't have one, estimate honestly and label it.`,
  weak: (c) =>
    `Replace "${c.v}" with a verb that has a result attached: shipped, cut, grew, led, launched.`,
  summary: () =>
    `One sentence: what you do, for whom, and the result you're known for. No adjectives.`,
  skills: () =>
    `Cut to 8–12 skills you'd defend in an interview. Group them: languages, tools, domains.`,
  filler: (c) =>
    `Cut "${c.w}" and spend the space on a tool or result a hiring manager would actually test you on.`,
  nosummary: () =>
    `Add one line under your name: what you do, for whom, and the result you're known for.`,
  references: () => `Delete the line. Everyone knows references exist.`,
  first: () => `Drop "I" and start with the verb. "Led the migration" beats "I led the migration".`,
  long: () => `Cut to one page. Every line must earn its place or it's costing you the interview.`,
  short: () => `Add 2–3 bullets per role, each with a number and an outcome.`,
  contact: () => `Add email, phone and LinkedIn in the header, on one line.`,
  caps: () => `Use sentence case. Emphasis comes from the content, not the keyboard.`,
  emoji: () => `Remove the emoji. Use words; they're free.`,
  passive: () => `Name the actor and the action: "Led X to Y", not "X was led".`,
  repeated: (c) => `Say "${c.w}" once, then trust the reader.`,
  cliche: (c) => `Replace "${c.c}" with a specific example and a number.`,
  vague: (c) => `Attach a number, a name or a timeframe to "${c.v}".`,
  dates: () => `Add month + year to every role, and account for any gap longer than six months.`,
  noskills: () => `Add a short skills section grouped by category.`,
  longbullet: () => `Split it into two bullets or cut to the single result.`,
  fallback: () => `Rewrite it as: verb + what you did + the measurable outcome.`,
  praise: () =>
    `Nothing to fix. Copy this structure into every other bullet: verb + what you did + measurable outcome.`,
};

const SEV: Record<string, Severity> = {
  buzzword: "medium",
  metrics: "fatal",
  weak: "medium",
  summary: "fatal",
  skills: "medium",
  filler: "medium",
  nosummary: "medium",
  references: "fatal",
  first: "mild",
  long: "medium",
  short: "medium",
  contact: "fatal",
  caps: "mild",
  emoji: "medium",
  passive: "medium",
  repeated: "mild",
  cliche: "medium",
  vague: "medium",
  dates: "medium",
  noskills: "medium",
  longbullet: "mild",
  fallback: "medium",
  praise: "mild",
};

const VERDICTS: Record<string, string[]> = {
  brutal: [
    "This resume is a cry for help with a cover letter.",
    "We've seen worse. In a museum. Under 'what not to do.'",
    "Reading this felt like being cc'd on someone else's mistake.",
  ],
  bad: [
    "There is a good resume in here, and it is currently being held hostage by adjectives.",
    "You have experience. You have just described it like a witness statement.",
    "This is what happens when a career is written by someone who hates verbs.",
  ],
  meh: [
    "Competent, but written like you're being held hostage by a thesaurus.",
    "This resume will get you interviews, and then explain itself badly in them.",
    "Perfectly average. Which, in this market, is a rounding error.",
  ],
  ok: [
    "Actually decent. Annoying that we had to read all of it to find out.",
    "Solid. A few numbers away from being dangerous.",
    "You're closer than you think, which is the most frustrating place to be.",
  ],
  good: [
    "Genuinely good. We're as surprised as you are.",
    "This resume has a pulse. Give it a personality and it might get hired.",
    "Strong. Now stop adding things. It's working.",
  ],
  great: [
    "Suspiciously good. Are you sure you wrote this?",
    "We came to roast and left taking notes. Unacceptable.",
    "This is a good resume. Please stop reading your own press.",
  ],
};

const HEADLINES: Record<string, string> = {
  buzzword: "Certified Buzzword Criminal",
  metrics: "The Unquantified",
  weak: "A Monument to 'Responsible For'",
  summary: "The LinkedIn Poem",
  skills: "Human Buzzword Dispenser",
  references: "References Available, Personality Pending",
  long: "The Hostage Note",
  dates: "The Time Traveller",
  contact: "The Missing Person",
  default: "Professionally Vague",
};

/* ------------------------------------------------------------------ */
/* main                                                               */
/* ------------------------------------------------------------------ */

export function analyze(
  raw: string,
  tone: Tone,
  opts?: { pages?: number },
): Analysis {
  const text = raw
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const words = text.split(/\s+/).filter(Boolean).length;
  const lower = text.toLowerCase();
  const seed = hash(text);
  const ti = tone === "mild" ? 0 : tone === "savage" ? 1 : 2;

  const sections = parseSections(lines);
  const bullets = collectBullets(lines);
  const sectionNames = Object.keys(sections);

  const summary = (
    sections["summary"] ??
    sections["profile"] ??
    sections["objective"] ??
    sections["about"] ??
    []
  ).join(" ");

  const skillsLines =
    sections["skills"] ??
    sections["technical skills"] ??
    sections["core skills"] ??
    [];
  const skillsText = skillsLines.join(" ");
  const skills = skillsText
    .split(/[,•|/\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);

  const expText = sectionNames
    .filter((k) => /experience|employment/.test(k))
    .map((k) => sections[k].join("\n"))
    .join("\n");
  const expLines = expText.split("\n").filter(Boolean);

  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ?? "";
  const phone = text.match(/(\+?\d[\d\s().-]{7,}\d)/)?.[0] ?? "";
  const linkedin = /linkedin\.com\/in\//i.test(text);
  const github = /github\.com\//i.test(text);
  const hasSkills = skillsLines.length > 0;
  const hasExperience = sectionNames.some((k) => /experience|employment/.test(k));
  const hasEducation = sectionNames.some((k) => /education/.test(k));
  const hasDates = /\b(19|20)\d{2}\b/.test(expText);

  const buzzHits = BUZZWORDS.filter((b) =>
    new RegExp(`\\b${escapeRe(b)}\\b`, "i").test(text),
  );
  const buzzSet = new Set(buzzHits);
  const clicheHits = CLICHES.filter((c) =>
    new RegExp(`\\b${escapeRe(c)}\\b`, "i").test(text),
  );
  const uniqueClicheHits = clicheHits.filter((c) => !buzzSet.has(c));
  const clicheSet = new Set(clicheHits);
  const vagueHits = VAGUE.filter((v) =>
    new RegExp(`\\b${escapeRe(v)}\\b`, "i").test(text),
  );
  const uniqueVagueHits = vagueHits.filter(
    (v) => !buzzSet.has(v) && !clicheSet.has(v),
  );
  const weakHits = WEAK_VERBS.filter((v) =>
    new RegExp(`\\b${escapeRe(v)}\\b`, "i").test(text),
  );

  const vagueBurnHits = [
    ...vagueHits,
    ...VAGUE_EXTRA.filter((v) => lower.includes(v)),
  ];

  const bulletsWithMetrics = bullets.filter((b) => hasMetric(b.text));
  const metricRatio = bullets.length
    ? bulletsWithMetrics.length / bullets.length
    : 0;
  const actionRatio = bullets.length
    ? bullets.filter((b) => ACTION_VERBS.has(firstWord(b.text))).length /
      bullets.length
    : 0;

  const passiveLines = lines.filter(
    (l) =>
      /\b(was|were|been|being|is|are)\s+\w+(ed|en)\b/i.test(l) ||
      /was responsible for/i.test(l),
  );
  const firstPersonLines = lines.filter(
    (l) => /\bI\b/.test(l) || /\bmy\b/i.test(l),
  );
  const longBullets = bullets.filter((b) => b.text.length > 220);
  const capsLines = lines.slice(1).filter(
    (l) =>
      l.length > 10 &&
      l === l.toUpperCase() &&
      /[A-Z]{4,}/.test(l) &&
      l.split(/\s+/).length > 1,
  );
  const emojiLine =
    lines.find((l) => /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(l)) ?? "";
  const referencesLine = findLine(lines, /references available/i);
  const genericSummary =
    summary.length > 0 &&
    (buzzHits.some((b) => summary.toLowerCase().includes(b)) ||
      /seeking|objective|aspiring|looking for/i.test(summary));

  const tokens = lower
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 5 && !STOPWORDS.has(w));
  const freq = new Map<string, number>();
  for (const t of tokens) freq.set(t, (freq.get(t) ?? 0) + 1);
  const repeated = [...freq.entries()].sort((a, b) => b[1] - a[1])[0];

  /* ---------------- scores ---------------- */

  const impact = clamp(
    Math.round(metricRatio * 24 + actionRatio * 6 - (bullets.length < 3 ? 3 : 0)),
    0,
    30,
  );
  const specificity = clamp(
    Math.round(
      20 -
        buzzHits.length * 2.4 -
        uniqueClicheHits.length * 1.4 -
        uniqueVagueHits.length * 1.8,
    ),
    0,
    20,
  );
  const clarity = clamp(
    Math.round(
      20 -
        passiveLines.length * 1.6 -
        firstPersonLines.length * 1.1 -
        longBullets.length * 1.2,
    ),
    0,
    20,
  );

  let ats = 6;
  if (email) ats += 3;
  if (phone) ats += 2;
  if (linkedin) ats += 2;
  if (github) ats += 1;
  if (hasSkills) ats += 2;
  if (hasExperience) ats += 2;
  if (hasEducation) ats += 1;
  if (words >= 250 && words <= 900) ats += 1;
  const atsScore = clamp(ats, 0, 20);

  let cred = 9;
  if (referencesLine) cred -= 3;
  if (vagueHits.length) cred -= Math.min(3, vagueHits.length * 1.5);
  if (skills.length > 25) cred -= 2;
  if (metricRatio > 0.5) cred += 1;
  const credibility = clamp(Math.round(cred), 0, 10);

  const subscores: SubScores = {
    impact,
    specificity,
    clarity,
    ats: atsScore,
    credibility,
  };
  const score = clamp(
    impact + specificity + clarity + atsScore + credibility,
    8,
    96,
  );
  const grade = gradeFor(score);
  const percentile = percentileFor(score);

  /* ---------------- burns ---------------- */

  const burns: Burn[] = [];
  const used = new Set<string>();

  function push(
    cat: string,
    quote: string,
    section: string,
    ctx: Ctx,
    severity?: Severity,
    variant = 0,
  ) {
    const q = truncate(normalizeQuote(quote), 240);
    if (!q || used.has(q)) return;
    used.add(q);
    const templates = T[cat];
    burns.push({
      id: `b${burns.length + 1}`,
      quote: q,
      section: section || "Resume",
      burn: templates[(ti + variant) % templates.length](ctx),
      fix: FIX[cat](ctx),
      severity: severity ?? SEV[cat] ?? "medium",
    });
  }

  if (buzzHits.length) {
    const top = buzzHits
      .map((b) => ({ b, n: countOccurrences(text, b) }))
      .sort((a, b) => b.n - a.n)[0];
    const line = findLine(lines, new RegExp(`\\b${escapeRe(top.b)}\\b`, "i"));
    push("buzzword", line || summary, sectionFor(lines, line), {
      w: top.b,
      n: top.n,
    });
  }

  if (metricRatio < 0.4 && bullets.length >= 2) {
    const candidate =
      bullets.find((b) => !hasMetric(b.text) && WEAK_VERBS.some((v) => b.text.toLowerCase().includes(v))) ??
      bullets.find((b) => !hasMetric(b.text)) ??
      bullets[0];
    push("metrics", candidate.text, titleSection(candidate.section), {});
  }

  if (!hasDates && hasExperience) {
    push("dates", expLines[0] ?? lines[0], "Experience", {});
  }

  if (weakHits.length) {
    const line =
      lines.find(
        (l) =>
          !used.has(truncate(normalizeQuote(l), 240)) &&
          weakHits.some((v) =>
            new RegExp(`\\b${escapeRe(v)}\\b`, "i").test(l),
          ),
      ) ?? "";
    if (line) {
      const v =
        weakHits.find((v) =>
          new RegExp(`\\b${escapeRe(v)}\\b`, "i").test(line),
        ) ?? weakHits[0];
      push("weak", line, sectionFor(lines, line), { v });
    }
  }

  if (burns.length < 6) {
    const extra = lines.find(
      (l) =>
        !used.has(truncate(normalizeQuote(l), 240)) &&
        weakHits.some((v) =>
          new RegExp(`\\b${escapeRe(v)}\\b`, "i").test(l),
        ),
    );
    if (extra) {
      const v =
        weakHits.find((v) =>
          new RegExp(`\\b${escapeRe(v)}\\b`, "i").test(extra),
        ) ?? weakHits[0];
      push("weak", extra, sectionFor(lines, extra), { v }, undefined, 1);
    }
  }

  if (genericSummary) {
    const first = summary.split(/(?<=[.!?])\s/)[0] ?? summary;
    push("summary", first, "Summary", {});
  }

  if (skills.length > 18) {
    const sample = skills[Math.min(3, skills.length - 1)];
    push("skills", skillsLines[0] ?? skillsText, "Skills", {
      n: skills.length,
      w: sample,
    });
  }

  const fillerSkills = FILLER_SKILLS.filter((s) =>
    new RegExp(`\\b${escapeRe(s)}\\b`, "i").test(skillsText),
  );
  if (fillerSkills.length) {
    const match =
      skills.find((s) =>
        new RegExp(`\\b${escapeRe(fillerSkills[0])}\\b`, "i").test(s),
      ) ?? fillerSkills[0];
    push("filler", match, "Skills", { w: match });
  }

  if (referencesLine) push("references", referencesLine, "Footer", {});

  if (firstPersonLines.length) {
    const line = firstPersonLines[0];
    const sentence =
      line.split(/(?<=[.!?])\s+/).find((s) => /\bI\b/.test(s)) ?? line;
    push("first", sentence, sectionFor(lines, line), {
      q: truncate(sentence, 100),
    });
  }

  if (words > 900) {
    push("long", summary || bullets[0]?.text || lines[0], "Resume", {
      n: words,
    });
  } else if (words < 110) {
    push("short", summary || lines[0], "Resume", { n: words });
  }

  if (!email && !phone) {
    push("contact", lines[0] ?? text.slice(0, 120), "Header", {});
  }

  if (capsLines.length) {
    push("caps", capsLines[0], sectionFor(lines, capsLines[0]), {});
  }

  if (emojiLine) push("emoji", emojiLine, sectionFor(lines, emojiLine), {});

  if (passiveLines.length) {
    const line = passiveLines[0];
    push("passive", line, sectionFor(lines, line), { q: truncate(line, 120) });
  }

  if (repeated && repeated[1] >= 6) {
    const [w, n] = repeated;
    const line = findLine(lines, new RegExp(`\\b${escapeRe(w)}\\b`, "i"));
    push("repeated", line || summary, sectionFor(lines, line), { w, n });
  }

  const topCliche = clicheHits[0];
  if (topCliche) {
    const line = findLine(lines, new RegExp(escapeRe(topCliche), "i"));
    push("cliche", line || summary, sectionFor(lines, line), { c: topCliche });
  }

  const vagueCandidate = vagueBurnHits
    .filter((v) => v !== topCliche)
    .map((v) => ({
      v,
      line: findLine(lines, new RegExp(`\\b${escapeRe(v)}\\b`, "i")),
    }))
    .find(
      (entry) =>
        entry.line &&
        !used.has(truncate(normalizeQuote(entry.line), 240)),
    );

  if (vagueCandidate) {
    push(
      "vague",
      vagueCandidate.line,
      sectionFor(lines, vagueCandidate.line),
      { v: vagueCandidate.v },
    );
  }

  if (!summary.trim() && words > 100) {
    push("nosummary", lines[0], "Header", {});
  }

  if (!hasSkills) {
    push("noskills", summary || lines[0], "Resume", {});
  }

  if (longBullets.length) {
    const b = longBullets[0];
    push("longbullet", b.text, titleSection(b.section), {});
  }

  if (burns.length < 3) {
    const pool = [
      ...bullets.map((b) => ({ text: b.text, section: titleSection(b.section) })),
      { text: summary, section: "Summary" },
      ...lines.slice(0, 6).map((l) => ({ text: l, section: "Resume" })),
    ];
    let variant = 0;
    for (const p of pool) {
      if (burns.length >= 3) break;
      if (p.text.length < 24) continue;
      const good = score >= 70 && p.text.length >= 30;
      push(good ? "praise" : "fallback", p.text, p.section, {}, undefined, variant);
      variant += 1;
    }
  }

  const rank: Record<Severity, number> = { fatal: 0, medium: 1, mild: 2 };
  burns.sort((a, b) => rank[a.severity] - rank[b.severity]);

  /* ---------------- flags ---------------- */

  const flags: Flag[] = [];
  const addFlag = (id: string, label: string, count: number, severity: Severity) => {
    if (count > 0) flags.push({ id, label, count, severity });
  };
  addFlag("buzzwords", "Buzzwords", buzzHits.length, "medium");
  addFlag("metrics", "Bullets without numbers", bullets.length - bulletsWithMetrics.length, "fatal");
  addFlag("weak", "Weak verbs", weakHits.length, "medium");
  addFlag("skills", "Skill inflation", Math.max(0, skills.length - 18), "medium");
  addFlag("passive", "Passive voice", passiveLines.length, "medium");
  addFlag("caps", "All-caps lines", capsLines.length, "mild");
  addFlag("references", "References line", referencesLine ? 1 : 0, "fatal");
  addFlag("dates", "Missing dates", hasDates || !hasExperience ? 0 : 1, "medium");

  /* ---------------- headline + verdict ---------------- */

  let headline = HEADLINES.default;
  if (buzzHits.length >= 3) headline = HEADLINES.buzzword;
  else if (!hasDates && hasExperience) headline = HEADLINES.dates;
  else if (metricRatio === 0 && bullets.length >= 3) headline = HEADLINES.metrics;
  else if (weakHits.length >= 2) headline = HEADLINES.weak;
  else if (genericSummary) headline = HEADLINES.summary;
  else if (skills.length > 25) headline = HEADLINES.skills;
  else if (referencesLine) headline = HEADLINES.references;
  else if (words > 900) headline = HEADLINES.long;
  else if (!email && !phone) headline = HEADLINES.contact;
  else if (score >= 80) headline = "Suspiciously Competent";

  const band =
    score < 25 ? "brutal" : score < 40 ? "bad" : score < 55 ? "meh" : score < 70 ? "ok" : score < 85 ? "good" : "great";
  const verdict = pick(VERDICTS[band], seed);

  /* ---------------- meta + scan ---------------- */

  const nameLine = lines.find(
    (l, i) =>
      i < 4 &&
      l.length >= 2 &&
      l.length <= 42 &&
      !/@|https?:|www\.|\d{3}/i.test(l) &&
      !HEADING_RE.test(l),
  );
  const roleLine = lines.find(
    (l, i) =>
      i < 5 &&
      l !== nameLine &&
      l.length <= 70 &&
      !/@|https?:|www\.|\d{3}/i.test(l) &&
      !HEADING_RE.test(l),
  );

  const meta: ResumeMeta = {
    name: nameLine ? nameLine.replace(/\s+/g, " ") : "Your Resume",
    role: roleLine ?? "",
    words,
    pages: opts?.pages ? Math.max(1, opts.pages) : Math.max(1, Math.ceil(words / 450)),
    chars: text.length,
  };

  const scan = [
    meta.name,
    meta.role,
    expLines[0],
    bullets[0]?.text,
    skillsLines[0],
  ]
    .map((s) => (s ? truncate(collapse(s), 130) : ""))
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .slice(0, 5);

  /* ---------------- fixes ---------------- */

  const fixes: string[] = [];
  for (const b of burns) {
    if (fixes.length >= 5) break;
    if (!fixes.includes(b.fix)) fixes.push(b.fix);
  }
  const extras = [
    metricRatio < 0.5
      ? "Put a number in at least half your bullets. Percentages, counts, time saved, revenue — pick one."
      : "Your numbers are good. Make sure each one names the outcome, not just the activity.",
    hasSkills
      ? "Order skills by what the job asks for, not by what you like."
      : "Add a skills section with 8–12 things you'd defend in an interview.",
    "One page unless you have 10+ years. Recruiters skim; give them less to skim.",
    "Every bullet: verb + what + measurable outcome. Delete everything that isn't one of those.",
    "Read it out loud. Any sentence you wouldn't say to a person is a sentence to cut.",
  ];
  for (const e of extras) {
    if (fixes.length >= 5) break;
    if (!fixes.includes(e)) fixes.push(e);
  }

  return {
    score,
    grade,
    percentile,
    verdict,
    headline,
    subscores,
    burns: burns.slice(0, 7),
    fixes,
    flags,
    scan,
    meta,
  };
}

/* ------------------------------------------------------------------ */
/* utilities                                                          */
/* ------------------------------------------------------------------ */

function sectionFor(lines: string[], line: string): string {
  if (!line) return "Resume";
  let current = "Header";
  for (const l of lines) {
    const clean = cleanHeading(l);
    if (clean.length < 40 && HEADING_RE.test(clean)) {
      current = clean;
    }
    if (l === line) return titleCase(current);
  }
  return "Resume";
}

function titleSection(section: string): string {
  return titleCase(section || "Resume");
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function gradeFor(score: number): string {
  if (score >= 90) return "A";
  if (score >= 85) return "A-";
  if (score >= 80) return "B+";
  if (score >= 75) return "B";
  if (score >= 70) return "B-";
  if (score >= 65) return "C+";
  if (score >= 60) return "C";
  if (score >= 55) return "C-";
  if (score >= 50) return "D+";
  if (score >= 45) return "D";
  if (score >= 40) return "D-";
  return "F";
}

export function percentileFor(score: number): number {
  return clamp(Math.round(100 - 0.55 * score - 0.0045 * score * score), 3, 98);
}
