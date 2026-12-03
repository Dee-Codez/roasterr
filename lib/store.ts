import { createHash, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { databaseEnabled, getPool } from "./db";
import { getSeedReport } from "./seed";
import type { Report, ResumeMeta } from "./types";

const DATA_DIR = path.join(process.cwd(), ".data", "reports");

type StoredMeta = ResumeMeta & { _deleteHash?: string };

const globalStore = globalThis as typeof globalThis & {
  __roasterrReports?: Map<string, Report>;
  __roasterrDeleteHashes?: Map<string, string>;
};

const memory = (globalStore.__roasterrReports ??= new Map<string, Report>());
const memoryDeleteHashes = (globalStore.__roasterrDeleteHashes ??= new Map<
  string,
  string
>());

function fileFor(slug: string): string {
  return path.join(DATA_DIR, `${slug.replace(/[^a-z0-9-]/gi, "")}.json`);
}

export function hashDeleteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function tokensMatch(expectedHash: string, candidateToken: string): boolean {
  if (!expectedHash || !candidateToken) return false;
  const candidateHash = hashDeleteToken(candidateToken);
  const a = Buffer.from(expectedHash, "hex");
  const b = Buffer.from(candidateHash, "hex");
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

function sanitizeMeta(meta: StoredMeta): ResumeMeta {
  const { _deleteHash: _ignored, ...clean } = meta;
  void _ignored;
  return clean;
}

type RoastRow = Omit<Report, "createdAt" | "meta"> & {
  created_at: Date | string;
  meta: StoredMeta;
};

function rowToReport(row: RoastRow): Report {
  return {
    slug: row.slug,
    createdAt: new Date(row.created_at).toISOString(),
    tone: row.tone,
    score: row.score,
    grade: row.grade,
    percentile: row.percentile,
    verdict: row.verdict,
    headline: row.headline,
    subscores: row.subscores,
    burns: row.burns,
    fixes: row.fixes,
    flags: row.flags,
    scan: row.scan,
    meta: sanitizeMeta(row.meta),
    source: row.source,
  };
}

async function saveToDatabase(
  report: Report,
  deleteHash?: string,
): Promise<boolean> {
  if (!databaseEnabled()) return false;

  const storedMeta: StoredMeta = deleteHash
    ? { ...report.meta, _deleteHash: deleteHash }
    : report.meta;

  try {
    await getPool().query(
      `insert into public.roasts
        (slug, tone, score, grade, percentile, verdict, headline,
         subscores, burns, fixes, flags, scan, meta, source, is_public)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,true)
       on conflict (slug) do update set
         tone = excluded.tone,
         score = excluded.score,
         grade = excluded.grade,
         percentile = excluded.percentile,
         verdict = excluded.verdict,
         headline = excluded.headline,
         subscores = excluded.subscores,
         burns = excluded.burns,
         fixes = excluded.fixes,
         flags = excluded.flags,
         scan = excluded.scan,
         meta = excluded.meta,
         source = excluded.source,
         is_public = true,
         deleted_at = null`,
      [
        report.slug,
        report.tone,
        report.score,
        report.grade,
        report.percentile,
        report.verdict,
        report.headline,
        JSON.stringify(report.subscores),
        JSON.stringify(report.burns),
        JSON.stringify(report.fixes),
        JSON.stringify(report.flags),
        JSON.stringify(report.scan),
        JSON.stringify(storedMeta),
        report.source,
      ],
    );
    return true;
  } catch (err) {
    console.warn(
      "[roasterr] postgres save failed:",
      err instanceof Error ? err.message : err,
    );
    return false;
  }
}

export async function saveReport(
  report: Report,
  deleteHash?: string,
): Promise<void> {
  memory.set(report.slug, report);
  if (deleteHash) memoryDeleteHashes.set(report.slug, deleteHash);

  if (databaseEnabled()) {
    const saved = await saveToDatabase(report, deleteHash);
    if (!saved) {
      throw new Error("Could not persist roast report.");
    }
    return;
  }

  const storedReport = deleteHash
    ? { ...report, meta: { ...report.meta, _deleteHash: deleteHash } }
    : report;

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(
      fileFor(report.slug),
      JSON.stringify(storedReport),
      "utf8",
    );
  } catch {
    // Read-only filesystem: memory keeps it alive for this process.
  }
}

export async function getReport(slug: string): Promise<Report | null> {
  const seed = getSeedReport(slug);
  if (seed) return seed;

  if (databaseEnabled()) {
    try {
      const { rows } = await getPool().query<RoastRow>(
        `select * from public.roasts
         where slug = $1 and deleted_at is null
         limit 1`,
        [slug],
      );
      if (rows[0]) {
        const report = rowToReport(rows[0]);
        memory.set(slug, report);
        return report;
      }
      memory.delete(slug);
      memoryDeleteHashes.delete(slug);
      return null;
    } catch (err) {
      console.warn(
        "[roasterr] postgres read failed, checking fallback store:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  if (memory.has(slug)) return memory.get(slug) ?? null;

  try {
    const raw = await fs.readFile(fileFor(slug), "utf8");
    const parsed = JSON.parse(raw) as Report & { meta: StoredMeta };
    if (!parsed?.slug || typeof parsed.score !== "number") return null;
    if (parsed.meta?._deleteHash) {
      memoryDeleteHashes.set(slug, parsed.meta._deleteHash);
    }
    const clean: Report = { ...parsed, meta: sanitizeMeta(parsed.meta) };
    memory.set(slug, clean);
    return clean;
  } catch {
    return null;
  }
}

export async function verifyAndDeleteReport(
  slug: string,
  token: string,
): Promise<"deleted" | "not_found" | "forbidden"> {
  if (databaseEnabled()) {
    try {
      const { rows } = await getPool().query<{ meta: StoredMeta }>(
        `select meta from public.roasts
         where slug = $1 and deleted_at is null
         limit 1`,
        [slug],
      );
      if (!rows[0]) {
        memory.delete(slug);
        memoryDeleteHashes.delete(slug);
        return "not_found";
      }
      const expected = rows[0].meta?._deleteHash ?? "";
      if (!tokensMatch(expected, token)) {
        return "forbidden";
      }
      await getPool().query(`delete from public.roasts where slug = $1`, [slug]);
      memory.delete(slug);
      memoryDeleteHashes.delete(slug);
      return "deleted";
    } catch (err) {
      console.warn(
        "[roasterr] postgres delete failed:",
        err instanceof Error ? err.message : err,
      );
      throw err;
    }
  }

  let expectedHash = memoryDeleteHashes.get(slug);
  if (!expectedHash) {
    try {
      const raw = await fs.readFile(fileFor(slug), "utf8");
      const parsed = JSON.parse(raw) as { meta?: StoredMeta };
      expectedHash = parsed.meta?._deleteHash;
    } catch {
      return memory.has(slug) ? "forbidden" : "not_found";
    }
  }

  if (!expectedHash || !tokensMatch(expectedHash, token)) {
    return "forbidden";
  }

  memory.delete(slug);
  memoryDeleteHashes.delete(slug);
  try {
    await fs.unlink(fileFor(slug));
  } catch {
    // already gone
  }
  return "deleted";
}

export async function deleteReport(slug: string): Promise<void> {
  memory.delete(slug);
  memoryDeleteHashes.delete(slug);

  if (databaseEnabled()) {
    try {
      await getPool().query(`delete from public.roasts where slug = $1`, [slug]);
    } catch (err) {
      console.warn(
        "[roasterr] postgres delete failed:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  try {
    await fs.unlink(fileFor(slug));
  } catch {
    // already gone
  }
}

export async function listRecentReports(limit = 12): Promise<Report[]> {
  if (databaseEnabled()) {
    try {
      const { rows } = await getPool().query<RoastRow>(
        `select * from public.roasts
         where is_public = true and deleted_at is null
         order by created_at desc
         limit $1`,
        [limit],
      );
      return rows.map(rowToReport);
    } catch (err) {
      console.warn(
        "[roasterr] postgres list failed, using file store:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  const found = new Map<string, Report>(memory);

  try {
    const files = await fs.readdir(DATA_DIR);
    await Promise.all(
      files
        .filter((f) => f.endsWith(".json"))
        .map(async (f) => {
          const slug = f.replace(/\.json$/, "");
          if (found.has(slug)) return;
          try {
            const raw = await fs.readFile(path.join(DATA_DIR, f), "utf8");
            const parsed = JSON.parse(raw) as Report & { meta: StoredMeta };
            if (parsed?.slug) {
              found.set(slug, { ...parsed, meta: sanitizeMeta(parsed.meta) });
            }
          } catch {
            // skip a broken file
          }
        }),
    );
  } catch {
    // no data directory yet
  }

  return [...found.values()]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit);
}
