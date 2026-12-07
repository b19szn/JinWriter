import "server-only";
import { db } from "@/lib/db";

/** "Active" = seen within this many days. Used across the panel so the numbers agree. */
export const ACTIVE_DAYS = 7;

export const USER_FILTERS = ["all", "admins", "active", "suspended", "locked"] as const;
export type UserFilter = (typeof USER_FILTERS)[number];
export const USER_SORTS = ["newest", "oldest", "name", "recent"] as const;
export type UserSort = (typeof USER_SORTS)[number];

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Escape LIKE wildcards so a search for "50%" matches literally. */
export const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

// ── Overview ────────────────────────────────────────────────────────────────

export interface OverviewStats {
  totalUsers: number;
  newThisWeek: number;
  newLastWeek: number;
  activeUsers: number;
  activeSessions: number;
  admins: number;
  suspended: number;
  locked: number;
}

export async function getOverviewStats(): Promise<OverviewStats> {
  const [row] = await db()<Record<keyof OverviewStats, string>[]>`
    select
      (select count(*) from users)                                                          as "totalUsers",
      (select count(*) from users where created_at >= now() - interval '7 days')            as "newThisWeek",
      (select count(*) from users where created_at >= now() - interval '14 days'
                                    and created_at <  now() - interval '7 days')            as "newLastWeek",
      (select count(*) from users where last_seen_at >= now() - make_interval(days => ${ACTIVE_DAYS})
                                    and suspended_at is null)                               as "activeUsers",
      (select count(*) from sessions where expires_at > now())                              as "activeSessions",
      (select count(*) from users where is_admin and suspended_at is null)                  as "admins",
      (select count(*) from users where suspended_at is not null)                           as "suspended",
      (select count(*) from users where locked_until > now())                               as "locked"
  `;
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, Number(v)])) as unknown as OverviewStats;
}

export interface DailyCount {
  day: string; // YYYY-MM-DD (UTC)
  count: number;
}

/** Sign-ups per UTC day for the last `days` days, including days with none. */
export async function getSignupsByDay(days = 30): Promise<DailyCount[]> {
  const rows = await db()<{ day: string; count: string }[]>`
    select to_char(d.day, 'YYYY-MM-DD') as day, count(u.id) as count
    from generate_series(
           (now() at time zone 'utc')::date - (${days - 1})::int,
           (now() at time zone 'utc')::date,
           interval '1 day'
         ) as d(day)
    left join users u on (u.created_at at time zone 'utc')::date = d.day::date
    group by d.day
    order by d.day
  `;
  return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
}

// ── Users ───────────────────────────────────────────────────────────────────

export interface UserRow {
  id: string;
  email: string;
  name: string;
  is_admin: boolean;
  created_at: Date;
  last_seen_at: Date | null;
  suspended_at: Date | null;
  locked_until: Date | null;
  session_count: number;
}

export async function listUsers(opts: {
  q: string;
  filter: UserFilter;
  sort: UserSort;
  page: number;
  pageSize: number;
}): Promise<{ rows: UserRow[]; total: number }> {
  const sql = db();
  const q = opts.q.trim();
  const search = q ? sql`and (u.email ilike ${likePattern(q)} or u.name ilike ${likePattern(q)})` : sql``;
  const filter = {
    all: sql``,
    admins: sql`and u.is_admin`,
    active: sql`and u.last_seen_at >= now() - make_interval(days => ${ACTIVE_DAYS}) and u.suspended_at is null`,
    suspended: sql`and u.suspended_at is not null`,
    locked: sql`and u.locked_until > now()`,
  }[opts.filter];
  const order = {
    newest: sql`u.created_at desc`,
    oldest: sql`u.created_at asc`,
    name: sql`lower(u.name) asc, u.email asc`,
    recent: sql`u.last_seen_at desc nulls last`,
  }[opts.sort];

  const rows = await sql<(UserRow & { total: string })[]>`
    select u.id, u.email, u.name, u.is_admin, u.created_at, u.last_seen_at, u.suspended_at, u.locked_until,
           (select count(*)::int from sessions s where s.user_id = u.id and s.expires_at > now()) as session_count,
           count(*) over () as total
    from users u
    where true ${search} ${filter}
    order by ${order}, u.id
    limit ${opts.pageSize} offset ${(opts.page - 1) * opts.pageSize}
  `;
  return { rows, total: rows.length ? Number(rows[0].total) : 0 };
}

export async function getRecentSignups(limit = 6): Promise<UserRow[]> {
  return db()<UserRow[]>`
    select id, email, name, is_admin, created_at, last_seen_at, suspended_at, locked_until, 0 as session_count
    from users order by created_at desc limit ${limit}
  `;
}

export interface UserDetail extends UserRow {
  failed_logins: number;
}

export async function getUser(id: string): Promise<UserDetail | null> {
  if (!UUID_RE.test(id)) return null;
  const rows = await db()<UserDetail[]>`
    select u.id, u.email, u.name, u.is_admin, u.created_at, u.last_seen_at, u.suspended_at, u.locked_until,
           u.failed_logins,
           (select count(*)::int from sessions s where s.user_id = u.id and s.expires_at > now()) as session_count
    from users u where u.id = ${id}
  `;
  return rows[0] ?? null;
}

// ── Sessions ────────────────────────────────────────────────────────────────

export interface SessionRow {
  token_hash: string;
  user_id: string;
  email: string;
  name: string;
  created_at: Date;
  last_seen_at: Date;
  expires_at: Date;
  user_agent: string | null;
  ip: string | null;
}

export async function listSessions(opts: {
  userId?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ rows: SessionRow[]; total: number }> {
  const sql = db();
  const pageSize = opts.pageSize ?? 50;
  const page = opts.page ?? 1;
  const byUser = opts.userId ? sql`and s.user_id = ${opts.userId}` : sql``;
  const rows = await sql<(SessionRow & { total: string })[]>`
    select s.token_hash, s.user_id, u.email, u.name, s.created_at, s.last_seen_at, s.expires_at,
           s.user_agent, s.ip, count(*) over () as total
    from sessions s join users u on u.id = s.user_id
    where s.expires_at > now() ${byUser}
    order by s.last_seen_at desc, s.token_hash
    limit ${pageSize} offset ${(page - 1) * pageSize}
  `;
  return { rows, total: rows.length ? Number(rows[0].total) : 0 };
}

export async function countExpiredSessions(): Promise<number> {
  const [r] = await db()<{ n: string }[]>`select count(*) as n from sessions where expires_at <= now()`;
  return Number(r.n);
}

// ── Audit log ───────────────────────────────────────────────────────────────

export interface AuditRow {
  id: string;
  actor_id: string | null;
  actor_email: string;
  action: string;
  target_id: string | null;
  target_label: string | null;
  details: Record<string, unknown>;
  created_at: Date;
}

export async function listAudit(opts: {
  action?: string;
  targetId?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ rows: AuditRow[]; total: number }> {
  const sql = db();
  const pageSize = opts.pageSize ?? 50;
  const page = opts.page ?? 1;
  const byAction = opts.action ? sql`and action = ${opts.action}` : sql``;
  const byTarget = opts.targetId ? sql`and target_id = ${opts.targetId}` : sql``;
  const rows = await sql<(AuditRow & { total: string })[]>`
    select id::text, actor_id, actor_email, action, target_id, target_label, details, created_at,
           count(*) over () as total
    from admin_audit_log
    where true ${byAction} ${byTarget}
    order by created_at desc, id desc
    limit ${pageSize} offset ${(page - 1) * pageSize}
  `;
  return { rows, total: rows.length ? Number(rows[0].total) : 0 };
}
