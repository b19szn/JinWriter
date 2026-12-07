// Gives an existing account access to /admin. Usage: npm run db:make-admin -- you@example.com
// Admin rights live in the database (not a setting) because emails aren't verified:
// otherwise anyone could sign up with an admin's address before they do.
import postgres from "postgres";

const email = (process.argv[2] ?? "").trim().toLowerCase();
const revoke = process.argv.includes("--revoke");
if (!email || !process.env.DATABASE_URL) {
  console.error("Usage: npm run db:make-admin -- you@example.com [--revoke]   (needs DATABASE_URL in .env.local)");
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
try {
  const rows = await sql`update users set is_admin = ${!revoke} where email = ${email} returning email`;
  console.log(
    rows.length
      ? `${email} is ${revoke ? "no longer" : "now"} an admin.`
      : `No account for ${email}. Sign up on the site first, then run this again.`
  );
  if (!rows.length) process.exitCode = 1;
} finally {
  await sql.end();
}
