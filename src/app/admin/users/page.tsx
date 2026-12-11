import Link from "next/link";
import { Suspense } from "react";
import { Users, ChevronRight, CheckCircle2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { getOverviewStats, listUsers, USER_FILTERS, USER_SORTS, type UserFilter, type UserSort } from "@/lib/admin/queries";
import { formatNumber } from "@/lib/admin/format";
import UsersToolbar from "@/components/admin/UsersToolbar";
import { Avatar, Card, EmptyState, PageHeader, Pagination, Time, UserBadges, pageParam, param } from "@/components/admin/ui";

export const metadata = { title: "Users" };

const PAGE_SIZE = 25;

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminUsersPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = param(sp.q).slice(0, 100);
  const filter = (USER_FILTERS as readonly string[]).includes(param(sp.filter)) ? (param(sp.filter) as UserFilter) : "all";
  const sort = (USER_SORTS as readonly string[]).includes(param(sp.sort)) ? (param(sp.sort) as UserSort) : "newest";
  const page = pageParam(sp.page);

  const [{ rows, total }, stats] = await Promise.all([
    listUsers({ q, filter, sort, page, pageSize: PAGE_SIZE }),
    getOverviewStats(),
  ]);
  const counts = {
    all: stats.totalUsers,
    active: stats.activeUsers,
    admins: stats.admins,
    suspended: stats.suspended,
    locked: stats.locked,
  };

  return (
    <>
      <PageHeader
        title="Users"
        description={`${formatNumber(stats.totalUsers)} accounts. Open a user to manage their access, sessions and profile.`}
      />

      {param(sp.deleted) && (
        <p role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[0.84375rem] text-emerald-900">
          <CheckCircle2 size={16} /> The user was deleted.
        </p>
      )}

      <Card padded={false}>
        <Suspense>
          <UsersToolbar counts={counts} />
        </Suspense>

        {rows.length === 0 ? (
          <EmptyState icon={Users} title={q || filter !== "all" ? "No users match" : "No users yet"}>
            {q || filter !== "all" ? "Try a different search or filter." : "New accounts will appear here as people sign up."}
          </EmptyState>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block">
              <table className="w-full text-left text-[0.84375rem]">
                <thead>
                  <tr className="border-b border-stone-100 text-[0.71875rem] font-medium uppercase tracking-wider text-stone-500">
                    <th className="px-5 py-2.5 font-medium">User</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 font-medium">Joined</th>
                    <th className="px-3 py-2.5 font-medium">Last active</th>
                    <th className="px-3 py-2.5 text-right font-medium">Devices</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {rows.map((u) => (
                    <tr key={u.id} className="group relative hover:bg-stone-50">
                      <td className="px-5 py-3">
                        <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                          <Avatar name={u.name} email={u.email} />
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-stone-900">{u.name}</span>
                            <span className="block truncate text-[0.78125rem] text-stone-500">{u.email}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        <UserBadges user={u} />
                      </td>
                      <td className="px-3 py-3 text-stone-600">
                        <Time value={u.created_at} />
                      </td>
                      <td className="px-3 py-3 text-stone-600">
                        <Time value={u.last_seen_at} />
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-stone-600">{u.session_count}</td>
                      <td className="pr-4 text-stone-300 group-hover:text-stone-500">
                        <ChevronRight size={16} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <ul className="divide-y divide-stone-100 md:hidden">
              {rows.map((u) => (
                <li key={u.id}>
                  <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50">
                    <Avatar name={u.name} email={u.email} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.84375rem] font-medium text-stone-900">{u.name}</p>
                      <p className="truncate text-[0.75rem] text-stone-500">{u.email}</p>
                      <div className="mt-1.5 flex items-center gap-2 text-[0.71875rem] text-stone-500">
                        <UserBadges user={u} />
                        <span>
                          Seen <Time value={u.last_seen_at} fallback="never" />
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={16} className="shrink-0 text-stone-300" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="border-t border-stone-100">
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                basePath="/admin/users"
                params={{ q, filter: filter === "all" ? undefined : filter, sort: sort === "newest" ? undefined : sort }}
              />
            </div>
          </>
        )}
      </Card>
    </>
  );
}
