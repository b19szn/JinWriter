import "server-only";
import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

// One pool per server instance (reused across hot reloads in development).
const globalForDb = globalThis as unknown as { __jwSql?: Sql };

/** Lazily connects on first use, so builds don't need DATABASE_URL. */
export function db(): Sql {
  if (!globalForDb.__jwSql) {
    // Vercel's Neon integration may add a project prefix (JINWRITER_DATABASE_URL).
    const url = process.env.DATABASE_URL ?? process.env.JINWRITER_DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    globalForDb.__jwSql = postgres(url, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 15,
      // Works with connection poolers (e.g. Neon/PgBouncer) that don't support prepared statements.
      prepare: false,
    });
  }
  return globalForDb.__jwSql;
}
