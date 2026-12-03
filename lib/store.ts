import { promises as fs } from "node:fs";
import path from "node:path";
import { databaseEnabled, getPool } from "./db";
import { getSeedReport } from "./seed";
import type { Report } from "./types";

const DATA_DIR = path.join(process.cwd(), ".data", "reports");

const globalStore = globalThis as typeof globalThis & {
  __roasterrReports?: Map<string, Report>;
};

const memory = (globalStore.__roasterrReports ??= new Map<string, Report>());

function fileFor(slug: string): string {
  return path.join(DATA_DIR, `${slug.replace(/[^a-z0-9-]/gi, "")}.json`);
}

type RoastRow = Omit<Report, "createdAt"> & {
  created_at: Date | string;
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
    meta: row.meta,
    source: row.source,
  };
}

async function saveToDatabase(report: Report): Promise<boolean> {
  if (!databaseEnabled()) return false;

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
        JSON.stringify(report.meta),
        report.source,
      ],
    );
    return true;
  } catch (err) {
    console.warn(
      "[roasterr] postgres save failed, using file store:",
      err instanceof Error ? err.message : err,
    );
    return false;
  }
}

export async function saveReport(report: Report): Promise<void> {
  memory.set(report.slug, report);

  if (await saveToDatabase(report)) return;

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(fileFor(report.slug), JSON.stringify(report), "utf8");
  } catch {
    // Read-only filesystem (serverless): memory keeps it alive for this instance.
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
    } catch (err) {
      console.warn(
        "[roasterr] postgres read failed, using file store:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  if (memory.has(slug)) return memory.get(slug) ?? null;

  try {
    const raw = await fs.readFile(fileFor(slug), "utf8");
    const report = JSON.parse(raw) as Report;
    if (!report?.slug || typeof report.score !== "number") return null;
    memory.set(slug, report);
    return report;
  } catch {
    return null;
  }
}

export async function deleteReport(slug: string): Promise<void> {
  memory.delete(slug);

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
  const found = new Map<string, Report>(memory);

  if (databaseEnabled()) {
    try {
      const { rows } = await getPool().query<RoastRow>(
        `select * from public.roasts
         where is_public = true and deleted_at is null
         order by created_at desc
         limit $1`,
        [limit],
      );
      for (const row of rows) {
        found.set(row.slug, rowToReport(row));
      }
    } catch (err) {
      console.warn(
        "[roasterr] postgres list failed, using file store:",
        err instanceof Error ? err.message : err,
      );
    }
  }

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
            const report = JSON.parse(raw) as Report;
            if (report?.slug) found.set(slug, report);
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
