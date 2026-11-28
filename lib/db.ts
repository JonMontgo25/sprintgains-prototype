import "server-only";

/**
 * Tiny database layer.
 *
 * In production (Cloudflare Workers) we talk to Neon over HTTPS with the
 * Neon serverless driver: one fetch per query, no TCP sockets or pools.
 * For local development against a plain Postgres, set DATABASE_DRIVER=pg.
 *
 * Queries select DATE columns as text (col::text) so both drivers return
 * plain 'YYYY-MM-DD' strings.
 */

export type Row = Record<string, unknown>;
export type Statement = { text: string; params?: unknown[] };

interface Driver {
  query(text: string, params?: unknown[]): Promise<Row[]>;
  transaction(statements: Statement[]): Promise<Row[][]>;
}

let driverPromise: Promise<Driver> | null = null;

async function makeDriver(): Promise<Driver> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  if (process.env.DATABASE_DRIVER === "pg") {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    return {
      async query(text, params) {
        return (await pool.query(text, params as unknown[])).rows;
      },
      async transaction(statements) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const out: Row[][] = [];
          for (const s of statements) out.push((await client.query(s.text, s.params as unknown[])).rows);
          await client.query("COMMIT");
          return out;
        } catch (e) {
          await client.query("ROLLBACK");
          throw e;
        } finally {
          client.release();
        }
      },
    };
  }

  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(url);
  return {
    async query(text, params) {
      return (await sql.query(text, params ?? [])) as Row[];
    },
    async transaction(statements) {
      return (await sql.transaction(statements.map((s) => sql.query(s.text, s.params ?? [])))) as Row[][];
    },
  };
}

function driver() {
  // Workers isolates can't share I/O across requests, but the Neon HTTP
  // driver is stateless (fetch only), so caching it is safe.
  driverPromise ??= makeDriver();
  return driverPromise;
}

export async function query<T = Row>(text: string, params?: unknown[]): Promise<T[]> {
  return (await (await driver()).query(text, params)) as T[];
}

export async function one<T = Row>(text: string, params?: unknown[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function transaction(statements: Statement[]): Promise<Row[][]> {
  return (await driver()).transaction(statements);
}

/** Postgres error code, e.g. '23505' for a unique violation. */
export function pgCode(e: unknown): string | undefined {
  return typeof e === "object" && e !== null && "code" in e ? String((e as { code: unknown }).code) : undefined;
}
