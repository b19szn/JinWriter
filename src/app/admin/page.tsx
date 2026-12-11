import Link from "next/link";
import {
  Users,
  UserPlus,
  Activity,
  MonitorSmartphone,
  ShieldCheck,
  Ban,
  Lock,
  ArrowRight,
  ScrollText,
  CheckCircle2,
  CircleSlash,
  Wrench,
  Megaphone,
  BadgeDollarSign,
  Clock,
  RefreshCcw,
} from "lucide-react";
import { getBillingStats } from "@/lib/admin/billing-queries";
import { formatUsd } from "@/lib/billing/shared";
import { requireAdmin } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import {
  ACTIVE_DAYS,
  getOverviewStats,
  getRecentSignups,
  getSignupsByDay,
  listAudit,
} from "@/lib/admin/queries";
import { auditLabel } from "@/lib/admin/audit";
import { formatNumber } from "@/lib/admin/format";
import SignupsChart from "@/components/admin/SignupsChart";
import { Avatar, Badge, Card, EmptyState, PageHeader, StatCard, Time, UserBadges } from "@/components/admin/ui";

export const metadata = { title: "Overview" };

function WeekChange({ now, before }: { now: number; before: number }) {
  if (before === 0) return <span>{now ? `${now} this week` : "None this week"}</span>;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  return (
    <span>
      <span className={`font-medium ${up ? "text-emerald-700" : "text-rose-700"}`}>
        {up ? "▲" : "▼"} {Math.abs(pct)}%
      </span>{" "}
      vs last week
    </span>
  );
}

export default async function AdminOverviewPage() {
  const admin = await requireAdmin();
  const [stats, signups, recent, activity, settings, billing] = await Promise.all([
    getOverviewStats(),
    getSignupsByDay(30),
    getRecentSignups(6),
    listAudit({ pageSize: 6 }),
    getSiteSettings(),
    getBillingStats(),
  ]);
  const signups30 = signups.reduce((n, d) => n + d.count, 0);
  const firstName = admin.name.split(" ")[0];

  const status = [
    {
      label: "Sign-ups",
      on: settings.signupsEnabled,
      onText: "Open",
      offText: "Closed",
      icon: settings.signupsEnabled ? CheckCircle2 : CircleSlash,
      good: settings.signupsEnabled,
    },
    {
      label: "Maintenance mode",
      on: settings.maintenance.enabled,
      onText: "On",
      offText: "Off",
      icon: Wrench,
      good: !settings.maintenance.enabled,
    },
    {
      label: "Announcement",
      on: settings.announcement.enabled,
      onText: "Showing",
      offText: "Hidden",
      icon: Megaphone,
      good: true,
    },
  ];

  return (
    <>
      <PageHeader
        title={`Good to see you, ${firstName}`}
        description="Live numbers from your database. Everything here updates as people sign up and use JinWriter."
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total users"
          value={formatNumber(stats.totalUsers)}
          icon={Users}
          accent="ink"
          href="/admin/users"
          hint={`+${formatNumber(stats.newThisWeek)} this week`}
        />
        <StatCard
          label="New this week"
          value={formatNumber(stats.newThisWeek)}
          icon={UserPlus}
          accent="violet"
          href="/admin/users?sort=newest"
          hint={<WeekChange now={stats.newThisWeek} before={stats.newLastWeek} />}
        />
        <StatCard
          label={`Active (${ACTIVE_DAYS} days)`}
          value={formatNumber(stats.activeUsers)}
          icon={Activity}
          accent="emerald"
          href="/admin/users?filter=active"
          hint={
            stats.totalUsers
              ? `${Math.round((stats.activeUsers / stats.totalUsers) * 100)}% of all users`
              : "No users yet"
          }
        />
        <StatCard
          label="Signed-in sessions"
          value={formatNumber(stats.activeSessions)}
          icon={MonitorSmartphone}
          accent="sky"
          href="/admin/sessions"
          hint="Devices currently signed in"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Revenue (30 days)"
          value={formatUsd(billing.revenue30)}
          icon={BadgeDollarSign}
          accent="emerald"
          href="/admin/payments?status=paid"
          hint={`${formatNumber(billing.paid30)} paid · ${formatNumber(billing.payingUsers)} paying users`}
        />
        <StatCard
          label="Auto-renewing subscriptions"
          value={formatNumber(billing.activeSubscriptions)}
          icon={RefreshCcw}
          accent="sky"
          href="/admin/payments?provider=stripe"
          hint="Stripe and Paddle"
        />
        <StatCard
          label="Payments to review"
          value={formatNumber(billing.awaitingReview)}
          icon={Clock}
          accent={billing.awaitingReview ? "amber" : "violet"}
          href="/admin/payments?status=review"
          hint={billing.awaitingReview ? "Manual payments waiting for you" : "All caught up"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="Sign-ups, last 30 days"
          description={`${formatNumber(signups30)} new accounts · days in UTC`}
        >
          <SignupsChart data={signups} />
        </Card>

        <Card
          title="Site status"
          action={
            <Link href="/admin/settings" className="text-[0.78125rem] font-medium text-ink-700 hover:underline">
              Change
            </Link>
          }
        >
          <ul className="space-y-3">
            {status.map((s) => (
              <li key={s.label} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5 text-[0.84375rem] text-stone-700">
                  <s.icon size={16} className="text-stone-400" aria-hidden="true" />
                  {s.label}
                </span>
                <Badge tone={s.good ? (s.on ? "green" : "neutral") : "amber"}>{s.on ? s.onText : s.offText}</Badge>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-stone-100 pt-4 text-center">
            {[
              { label: "Admins", value: stats.admins, icon: ShieldCheck, href: "/admin/users?filter=admins" },
              { label: "Suspended", value: stats.suspended, icon: Ban, href: "/admin/users?filter=suspended" },
              { label: "Locked", value: stats.locked, icon: Lock, href: "/admin/users?filter=locked" },
            ].map((m) => (
              <Link key={m.label} href={m.href} className="rounded-lg py-2 hover:bg-stone-50">
                <m.icon size={15} className="mx-auto text-stone-400" aria-hidden="true" />
                <p className="mt-1 font-heading text-[1.25rem] tabular-nums text-stone-900">{m.value}</p>
                <p className="text-[0.71875rem] text-stone-500">{m.label}</p>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card
          title="Newest users"
          padded={false}
          action={
            <Link href="/admin/users" className="inline-flex items-center gap-1 text-[0.78125rem] font-medium text-ink-700 hover:underline">
              All users <ArrowRight size={13} />
            </Link>
          }
        >
          {recent.length ? (
            <ul className="divide-y divide-stone-100">
              {recent.map((u) => (
                <li key={u.id}>
                  <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-stone-50">
                    <Avatar name={u.name} email={u.email} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.84375rem] font-medium text-stone-900">{u.name}</p>
                      <p className="truncate text-[0.75rem] text-stone-500">{u.email}</p>
                    </div>
                    <div className="hidden sm:block">
                      <UserBadges user={u} />
                    </div>
                    <span className="w-20 shrink-0 text-right text-[0.75rem] text-stone-500">
                      <Time value={u.created_at} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Users} title="No users yet">
              New accounts will appear here as people sign up.
            </EmptyState>
          )}
        </Card>

        <Card
          title="Recent admin activity"
          padded={false}
          action={
            <Link href="/admin/audit" className="inline-flex items-center gap-1 text-[0.78125rem] font-medium text-ink-700 hover:underline">
              Audit log <ArrowRight size={13} />
            </Link>
          }
        >
          {activity.rows.length ? (
            <ul className="divide-y divide-stone-100">
              {activity.rows.map((a) => (
                <li key={a.id} className="flex items-start gap-3 px-5 py-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-500">
                    <ScrollText size={14} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 text-[0.8125rem]">
                    <p className="text-stone-900">
                      <span className="font-medium">{auditLabel(a.action)}</span>
                      {a.target_label && <span className="text-stone-500"> · {a.target_label}</span>}
                    </p>
                    <p className="mt-0.5 truncate text-[0.75rem] text-stone-500">by {a.actor_email}</p>
                  </div>
                  <span className="shrink-0 text-[0.75rem] text-stone-500">
                    <Time value={a.created_at} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={ScrollText} title="No admin actions yet">
              Changes you make to users and settings are recorded here.
            </EmptyState>
          )}
        </Card>
      </div>
    </>
  );
}
