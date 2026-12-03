import { randomBytes } from "node:crypto";
import { analyze } from "@/lib/analyze";
import { roastWithAI } from "@/lib/ai";
import { buildReport } from "@/lib/report";
import {
  cleanText,
  extractResume,
  MAX_BYTES,
  MAX_CHARS,
  MIN_CHARS,
} from "@/lib/parse";
import { hashDeleteToken, saveReport } from "@/lib/store";
import type { Tone } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const TONES: Tone[] = ["mild", "savage", "nightmare"];
const LIMIT = 6;
const WINDOW_MS = 10 * 60 * 1000;

const globalRate = globalThis as typeof globalThis & {
  __roasterrRate?: Map<string, number[]>;
};
const buckets = (globalRate.__roasterrRate ??= new Map<string, number[]>());

function limited(ip: string): boolean {
  const now = Date.now();

  if (buckets.size > 5_000) {
    for (const [key, stamps] of buckets) {
      if (!stamps.some((t) => now - t < WINDOW_MS)) buckets.delete(key);
    }
  }

  const hits = (buckets.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= LIMIT) {
    buckets.set(ip, hits);
    return true;
  }
  hits.push(now);
  buckets.set(ip, hits);
  return false;
}

function clientIp(req: Request): string {
  return (
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

export async function POST(req: Request) {
  if (limited(clientIp(req))) {
    return json(
      { error: "That's a lot of roasting. Take a breath and try again in ten minutes." },
      429,
    );
  }

  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BYTES + 250_000) {
    return json({ error: "That upload is too large. Keep it under 4MB." }, 413);
  }

  let text = "";
  let pages: number | undefined;
  let tone: Tone = "savage";

  try {
    const contentType = req.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();

      const rawTone = String(form.get("tone") ?? "savage") as Tone;
      if (TONES.includes(rawTone)) tone = rawTone;

      const file = form.get("file");
      if (file && typeof file !== "string") {
        const extracted = await extractResume(file);
        text = extracted.text;
        pages = extracted.pages;
      } else {
        text = cleanText(String(form.get("text") ?? ""));
      }
    } else {
      const rawBody = await req.text();
      if (rawBody.length > MAX_CHARS * 4) {
        return json({ error: "That payload is too large." }, 413);
      }
      const body = JSON.parse(rawBody) as { text?: string; tone?: Tone };
      text = cleanText(String(body.text ?? ""));
      if (body.tone && TONES.includes(body.tone)) tone = body.tone;
    }
  } catch (err) {
    return json(
      {
        error:
          err instanceof Error
            ? err.message
            : "We couldn't read that file. Try a PDF, DOCX, or paste the text.",
      },
      400,
    );
  }

  if (text.length < MIN_CHARS) {
    return json(
      { error: "That's not enough to roast. Paste the whole resume — we can take it." },
      400,
    );
  }
  if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS);

  const slug = randomBytes(5).toString("hex");
  const deleteToken = randomBytes(16).toString("hex");
  const base = analyze(text, tone, { pages });
  const ai = await roastWithAI(text, tone, base);
  const report = buildReport({ slug, text, tone, ai, pages });

  try {
    await saveReport(report, hashDeleteToken(deleteToken));
  } catch {
    return json(
      { error: "We couldn't save your roast right now. Please try again in a moment." },
      503,
    );
  }

  return json({ slug, report, deleteToken });
}
