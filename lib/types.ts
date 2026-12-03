export type Tone = "mild" | "savage" | "nightmare";
export type Severity = "mild" | "medium" | "fatal";

export interface Burn {
  id: string;
  quote: string;
  section: string;
  burn: string;
  fix: string;
  severity: Severity;
}

export interface SubScores {
  impact: number;
  specificity: number;
  clarity: number;
  ats: number;
  credibility: number;
}

export interface Flag {
  id: string;
  label: string;
  count: number;
  severity: Severity;
}

export interface ResumeMeta {
  name: string;
  role: string;
  words: number;
  pages: number;
  chars: number;
}

export interface Report {
  slug: string;
  createdAt: string;
  tone: Tone;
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
  source: "ai" | "heuristic";
}

export const TONE_LABEL: Record<Tone, string> = {
  mild: "Mild",
  savage: "Savage",
  nightmare: "HR's Nightmare",
};

export function percentileLabel(score: number, percentile: number): string {
  if (score >= 70) {
    return `Better than ${100 - percentile}% of resumes`;
  }
  return `Worse than ${percentile}% of resumes`;
}
