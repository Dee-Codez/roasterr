import { analyze } from "./analyze";
import type { Report, Tone } from "./types";

export interface AiRoast {
  verdict: string;
  headline: string;
  burns: {
    quote: string;
    section: string;
    burn: string;
    fix: string;
    severity: "mild" | "medium" | "fatal";
  }[];
  fixes: string[];
}

export function buildReport(opts: {
  slug: string;
  text: string;
  tone: Tone;
  ai?: AiRoast | null;
  createdAt?: string;
}): Report {
  const base = analyze(opts.text, opts.tone);
  const ai = opts.ai;

  return {
    slug: opts.slug,
    createdAt: opts.createdAt ?? new Date().toISOString(),
    tone: opts.tone,
    score: base.score,
    grade: base.grade,
    percentile: base.percentile,
    verdict: ai?.verdict?.trim() || base.verdict,
    headline:
      base.score >= 80
        ? base.headline
        : ai?.headline?.trim() || base.headline,
    subscores: base.subscores,
    burns: ai?.burns?.length
      ? ai.burns.map((b, i) => ({
          id: `b${i + 1}`,
          quote: b.quote,
          section: b.section,
          burn: b.burn,
          fix: b.fix,
          severity: b.severity,
        }))
      : base.burns,
    fixes: ai?.fixes?.length ? ai.fixes.slice(0, 5) : base.fixes,
    flags: base.flags,
    scan: base.scan,
    meta: base.meta,
    source: ai ? "ai" : "heuristic",
  };
}
