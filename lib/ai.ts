import { z } from "zod";
import type { Analysis } from "./analyze";
import { MAX_CHARS } from "./parse";
import type { AiRoast } from "./report";
import type { Tone } from "./types";

const BurnSchema = z.object({
  quote: z.string().min(3).max(320),
  section: z.string().min(1).max(40),
  burn: z.string().min(8).max(420),
  fix: z.string().min(8).max(420),
  severity: z.enum(["mild", "medium", "fatal"]),
});

const RoastSchema = z.object({
  verdict: z.string().min(8).max(170),
  headline: z.string().min(2).max(48),
  burns: z.array(BurnSchema).min(3).max(8),
  fixes: z.array(z.string().min(5).max(220)).min(3).max(6),
});

const TONE_BRIEF: Record<Tone, string> = {
  mild:
    "Playful teasing. Clever, never cruel. No profanity. The reader should laugh and still feel employable.",
  savage:
    "Sharp, quotable, ruthless about the writing. Punch up, never down. No profanity stronger than 'hell'.",
  nightmare:
    "Maximum brutality. Sparse profanity is allowed. Still no slurs, no protected traits, no threats — the writing is the target.",
};

type ProviderId = "groq" | "gemini";

interface Provider {
  id: ProviderId;
  key: string;
  model: string;
}

function selectedProvider(): Provider | null {
  const preferred = process.env.AI_PROVIDER?.toLowerCase();
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  const groq: Provider | null = groqKey
    ? {
        id: "groq",
        key: groqKey,
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      }
    : null;

  const gemini: Provider | null = geminiKey
    ? {
        id: "gemini",
        key: geminiKey,
        model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      }
    : null;

  if (preferred === "gemini") return gemini;
  if (preferred === "groq") return groq;
  return groq ?? gemini;
}

export function squash(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const SCHEMELESS_LINK_RE =
  /\b(?:www\.|(?:linkedin\.com|github\.com|gitlab\.com|bitbucket\.org|twitter\.com|x\.com|medium\.com|behance\.net|dribbble\.com|kaggle\.com|huggingface\.co)\/)\S+/gi;

export function redact(s: string): string {
  return s
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/https?:\/\/\S+/gi, "[link]")
    .replace(SCHEMELESS_LINK_RE, "[link]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, (m) =>
      m.replace(/\D/g, "").length >= 9 ? "[phone]" : m,
    );
}

export function hasContactDetails(s: string): boolean {
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(s)) return true;
  if (/https?:\/\/|www\./i.test(s)) return true;
  if (new RegExp(SCHEMELESS_LINK_RE.source, "i").test(s)) return true;
  const runs = s.match(/\+?\d[\d\s().-]{7,}\d/g) ?? [];
  return runs.some((m) => m.replace(/\D/g, "").length >= 9);
}

function looseJson(raw: string): unknown {
  const cleaned = raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function tidyQuote(raw: string): string {
  return raw
    .trim()
    .replace(/^[•·▪◦*\-–—]+\s*/, "")
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function aiEnabled(): boolean {
  return selectedProvider() !== null;
}

async function callGroq(
  provider: Provider,
  system: string,
  prompt: string,
): Promise<string | null> {
  const body: Record<string, unknown> = {
    model: provider.model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: prompt },
    ],
    temperature: 0.9,
    max_tokens: 2048,
    response_format: { type: "json_object" },
  };

  // GPT-OSS spends reasoning tokens before the JSON; low effort is enough for
  // a short roast and keeps latency down.
  if (provider.model.startsWith("openai/gpt-oss")) {
    body.reasoning_effort = "low";
  }

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${provider.key}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  });

  if (!res.ok) {
    console.warn(
      `[roasterr] groq ${res.status}: ${(await res.text()).slice(0, 200)}`,
    );
    return null;
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };

  return data.choices?.[0]?.message?.content ?? null;
}

async function callGemini(
  provider: Provider,
  system: string,
  prompt: string,
): Promise<string | null> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      provider.model,
    )}:generateContent?key=${encodeURIComponent(provider.key)}`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 1,
          maxOutputTokens: 2048,
          responseMimeType: "application/json",
        },
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_ONLY_HIGH",
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_ONLY_HIGH",
          },
        ],
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );

  if (!res.ok) {
    console.warn(
      `[roasterr] gemini ${res.status}: ${(await res.text()).slice(0, 200)}`,
    );
    return null;
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  };

  return (data.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
}

/**
 * Writes the roast prose with the configured provider (Groq by default,
 * Gemini optional). Returns null on any failure so the caller can fall back to
 * the deterministic engine. The score is never delegated to the model.
 */
export async function roastWithAI(
  text: string,
  tone: Tone,
  base: Analysis,
): Promise<AiRoast | null> {
  const provider = selectedProvider();
  if (!provider) return null;

  const redacted = redact(text);
  const resume = redacted.slice(0, MAX_CHARS);

  const system = [
    "You are RoastErr, a brutally funny resume roaster.",
    "You roast the document, never the person.",
    "NEVER mention or allude to age, gender, race, ethnicity, nationality, religion, disability, health, appearance, family status, or any protected characteristic.",
    "No slurs, no sexual content, no threats, no harassment. If the resume contains protected information, ignore it.",
    "Every burn must be specific to the quoted line. Generic advice is failure.",
    "When the writing is genuinely good, say so. A roast can include praise.",
    TONE_BRIEF[tone],
  ].join(" ");

  const issues = [
    `Overall score: ${base.score}/100 (grade ${base.grade}).`,
    base.flags.length
      ? `Detected issues: ${base.flags.map((f) => `${f.label} (${f.count})`).join(", ")}.`
      : "No major structural issues detected.",
    `Bullets with numbers: ${base.flags.find((f) => f.id === "metrics")?.count ? "few" : "most"}.`,
  ].join("\n");

  const prompt = `RESUME (between markers):
<<<
${resume}
>>>

${issues}

Write the roast. Rules:
- 5 to 7 burns, ordered worst first.
- Every burn MUST include a "quote" that is copied character-for-character from the resume. Do not paraphrase, fix grammar, or shorten with ellipses. If you cannot copy it exactly, pick a different line.
- "burn" is 1-2 sentences, funny, and only makes sense because of that quote.
- "fix" is a real, usable rewrite or instruction the person could apply today.
- "severity": "fatal" for the 2-3 worst, "medium" for the rest, "mild" rarely.
- Calibrate to the score. 80+ is a strong resume: quote its best lines, praise the specifics, and only nitpick small things. For 80+, no burn may be "fatal". 55-79 is mixed. Below 55 is harsh.
- For 80+, at least two burns must acknowledge something genuinely strong. Never call a line vague, buzzwordy, or unquantified when it already contains a specific tool, number, or result. Do not nitpick obvious units or well-known metrics, and do not call standard resume phrasing ungrammatical.
- Never claim or imply that a stated number, employer, promotion, or achievement is false, cherry-picked, or fabricated. The writing is the target, not the truth of the claims.
- "verdict": one savage line, max 160 characters, no quotation marks.
- "headline": a 2-4 word tabloid title that fits this specific resume and its score. Do not reuse a stock headline.
- "fixes": exactly 5 short, actionable items.
- Never invent facts, employers, numbers, or achievements.

Return ONLY valid JSON in this shape:
{"verdict":"...","headline":"...","burns":[{"quote":"...","section":"Experience","burn":"...","fix":"...","severity":"fatal"}],"fixes":["...","...","...","...","..."]}`;

  try {
    const raw =
      provider.id === "groq"
        ? await callGroq(provider, system, prompt)
        : await callGemini(provider, system, prompt);

    if (!raw) return null;

    const parsed = RoastSchema.safeParse(looseJson(raw));
    if (!parsed.success) {
      console.warn(`[roasterr] ${provider.id} returned invalid JSON`);
      return null;
    }

    const haystack = squash(text);
    const redactedHaystack = squash(redacted);
    const seen = new Set<string>();
    const burns = parsed.data.burns
      .map((b) => ({ ...b, quote: tidyQuote(b.quote) }))
      .filter((b) => {
        const needle = squash(b.quote);
        if (needle.length < 12) return false;
        if (!haystack.includes(needle) && !redactedHaystack.includes(needle)) {
          return false;
        }
        if (seen.has(needle)) return false;
        // Never publish a quote that carries contact details.
        if (hasContactDetails(b.quote)) return false;
        seen.add(needle);
        return true;
      });

    // The model must quote real lines. Fewer than three means it hallucinated.
    if (burns.length < 3) {
      console.warn(
        `[roasterr] only ${burns.length} verified quotes, falling back`,
      );
      return null;
    }

    const rank = { fatal: 0, medium: 1, mild: 2 } as const;
    burns.sort((a, b) => rank[a.severity] - rank[b.severity]);

    return {
      verdict: parsed.data.verdict,
      headline: parsed.data.headline,
      burns: burns.slice(0, 7),
      fixes: parsed.data.fixes,
    };
  } catch (err) {
    console.warn(
      `[roasterr] ${provider.id} failed:`,
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}
