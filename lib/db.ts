import { Pool } from "pg";

const globalDb = globalThis as typeof globalThis & {
  __roasterrPool?: Pool;
};

export function databaseEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPool(): Pool {
  if (!globalDb.__roasterrPool) {
    const connectionString = process.env.DATABASE_URL ?? "";
    const isSupabase = /supabase\.(co|com)/.test(connectionString);

    const pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
      // Supabase's pooler presents a self-signed chain; the connection is
      // still TLS-encrypted. Local Postgres usually has no TLS at all.
      ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
    });

    pool.on("error", (err) => {
      console.warn("[roasterr] postgres pool error:", err.message);
    });

    globalDb.__roasterrPool = pool;
  }

  return globalDb.__roasterrPool;
}
