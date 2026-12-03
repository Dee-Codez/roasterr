export interface HistoryEntry {
  slug: string;
  score: number;
  grade: string;
  headline: string;
  at: string;
  deleteToken?: string;
}

const KEY = "roasterr:history";
const LIMIT = 6;

export function readHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e): e is HistoryEntry =>
          Boolean(e) &&
          typeof e === "object" &&
          typeof (e as HistoryEntry).slug === "string" &&
          typeof (e as HistoryEntry).score === "number",
      )
      .slice(0, LIMIT);
  } catch {
    return [];
  }
}

export function pushHistory(entry: HistoryEntry): void {
  if (typeof window === "undefined") return;
  try {
    const next = [entry, ...readHistory().filter((e) => e.slug !== entry.slug)].slice(
      0,
      LIMIT,
    );
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage can be full or blocked; history is a nice-to-have.
  }
}

export function clearHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

export function removeHistory(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    const next = readHistory().filter((e) => e.slug !== slug);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function getDeleteToken(slug: string): string | null {
  return readHistory().find((e) => e.slug === slug)?.deleteToken ?? null;
}
