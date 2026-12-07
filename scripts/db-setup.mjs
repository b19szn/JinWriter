// Creates the auth tables. Usage: npm run db:setup
// Reads DATABASE_URL from the environment (npm script loads .env.local).
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local first.");
  process.exit(1);
}

const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
try {
  const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
  await sql.unsafe(schema);
  // Housekeeping: drop expired sessions.
  const { count } = await sql`delete from sessions where expires_at < now()`;
  console.log(`Database ready (users, sessions, admin, billing, usage, AI and affiliate tables). Removed ${count} expired session(s).`);
} catch (err) {
  console.error("Setup failed:", err.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
