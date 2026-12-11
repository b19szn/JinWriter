import Link from "next/link";
import { AlertTriangle, ArrowRight, ArrowUpRight, Clock, Gift, PenLine, ScanSearch, Sparkles, Zap } from "lucide-react";
import ActivityChart from "./ActivityChart";

// The signed-in home: what's left today, a way into each tool, and real activity. Each tool
// keeps one colour everywhere on the page (card icon, meter, chart series).

type Meter = { used: number; limit: number; total: number };

export interface DashboardData {
  firstName: string;
  today: string;
  resetsInMinutes: number;
  plan: { name: string; paid: boolean; wordsPerInput: number; expiresAt: string | null; renews: boolean; renewsAt: string | null };
  usage: { humanize: Meter; scan: Meter; write: Meter };
  history: { day: string; humanize: number; scan: number; write: number }[];
  nextPlan: { name: string; priceMonth: number; humanize: number; scans: number; writes: number; words: number } | null;
  affiliate: "active" | "open" | null;
}

const TOOLS = [
  {
    key: "humanize",
    title: "Humanizer",
    desc: "Rewrite AI-sounding text so it reads naturally, with your meaning, facts and citations kept.",
    href: "/dashboard/humanizer",
    icon: PenLine,
    color: "var(--tool-humanize)",
    tint: "bg-(--tool-humanize)/10",
    unit: "rewrites",
  },
  {
    key: "scan",
    title: "AI Detector",
    desc: "See how likely text is to be AI-written, with every AI-like sentence highlighted.",
    href: "/dashboard/ai-detector",
    icon: ScanSearch,
    color: "var(--tool-scan)",
    tint: "bg-(--tool-scan)/10",
    unit: "scans",
  },
  {
    key: "write",
    title: "AI Writer",
    desc: "Draft essays, posts and emails from a prompt, then refine them in a chat.",
    href: "/dashboard/ai-writer",
    icon: Sparkles,
    color: "var(--tool-write)",
    tint: "bg-(--tool-write)/10",
    unit: "messages",
  },
] as const;

const n = (v: number) => v.toLocaleString("en-US");
const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

function dateLine(iso: string) {
  // A date rather than "Good morning", which would be wrong in half the world's time zones.
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
}

function resetsIn(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-stone-200/90 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)] ${className}`}>{children}</section>;
}

export default function DashboardHome({ data }: { data: DashboardData }) {
  const { plan, usage } = data;
  const weekTotal = data.history.slice(-7).reduce((s, d) => s + d.humanize + d.scan + d.write, 0);
  const prevWeek = data.history.slice(0, -7).reduce((s, d) => s + d.humanize + d.scan + d.write, 0);
  const anyActivity = data.history.some((d) => d.humanize + d.scan + d.write > 0);
  const lowTool = TOOLS.find((t) => {
    const u = usage[t.key];
    return u.limit > 0 && u.used / u.limit >= 0.8;
  });

  return (
    <div className="relative min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:py-12">
        {/* ── Header ── */}
        <header className="flex flex-wrap items-end justify-between gap-4 pb-2">
          <div>
            <p className="text-[0.78125rem] font-medium uppercase tracking-[0.08em] text-stone-400">{dateLine(data.today)}</p>
            <h1 className="mt-1.5 text-[1.875rem] font-medium leading-tight text-stone-900 sm:text-[2.125rem]">
              Welcome back{data.firstName ? `, ${data.firstName}` : ""}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[0.78125rem] text-stone-600">
              <span className={`h-1.5 w-1.5 rounded-full ${plan.paid ? "bg-emerald-500" : "bg-stone-400"}`} aria-hidden="true" />
              {plan.name} plan
            </span>
            <Link
              href="/dashboard/billing"
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[0.8125rem] font-medium transition-colors ${
                plan.paid ? "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50" : "bg-ink-700 text-white hover:bg-ink-800"
              }`}
            >
              {plan.paid ? "Manage plan" : (<><Zap size={14} aria-hidden="true" /> Upgrade</>)}
            </Link>
          </div>
        </header>

        {lowTool && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[0.8125rem] text-amber-900">
            <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
            <span className="flex-1">
              You&apos;ve used {n(usage[lowTool.key].used)} of {n(usage[lowTool.key].limit)} {lowTool.unit} today. Your allowance resets in{" "}
              {resetsIn(data.resetsInMinutes)}.
            </span>
            {!plan.paid && (
              <Link href="/dashboard/billing" className="font-medium underline underline-offset-2">
                Get more with an upgrade
              </Link>
            )}
          </div>
        )}

        {/* ── Tools ── */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {TOOLS.map((t) => {
            const Icon = t.icon;
            const u = usage[t.key];
            const left = Math.max(0, u.limit - u.used);
            const pct = u.limit > 0 ? Math.min(100, (u.used / u.limit) * 100) : 100;
            return (
              <Link
                key={t.key}
                href={t.href}
                className="group flex flex-col rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_12px_28px_-16px_rgba(28,25,23,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-300"
              >
                <div className="flex items-start justify-between">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${t.tint}`} style={{ color: t.color }}>
                    <Icon size={19} strokeWidth={2.1} aria-hidden="true" />
                  </span>
                  <ArrowUpRight size={18} className="text-stone-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-stone-600" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-sans text-[1rem] font-semibold tracking-normal text-stone-900">{t.title}</h2>
                <p className="mt-1 flex-1 text-[0.8125rem] leading-relaxed text-stone-500">{t.desc}</p>

                <div className="mt-5 border-t border-stone-100 pt-4">
                  <div className="flex items-baseline justify-between text-[0.75rem]">
                    <span className="text-stone-500">Today</span>
                    <span className="tabular-nums text-stone-700">
                      <span className="font-semibold text-stone-900">{n(u.used)}</span> / {n(u.limit)}
                    </span>
                  </div>
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100"
                    role="progressbar"
                    aria-label={`${t.title} used today`}
                    aria-valuemin={0}
                    aria-valuemax={u.limit}
                    aria-valuenow={u.used}
                  >
                    <div className="h-full rounded-full transition-[width]" style={{ width: `${pct}%`, background: t.color }} />
                  </div>
                  <p className="mt-2 text-[0.71875rem] text-stone-400">
                    {left > 0 ? `${n(left)} ${t.unit} left` : `No ${t.unit} left today`} · {n(u.total)} all time
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* ── Activity + plan ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="flex flex-col p-5 sm:p-6 lg:col-span-2">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">Your activity</h2>
                <p className="mt-0.5 text-[0.78125rem] text-stone-500">Tool uses per day, last 14 days</p>
              </div>
              {anyActivity && (
                <div className="text-right">
                  <p className="text-[1.375rem] font-medium leading-none tabular-nums text-stone-900">{n(weekTotal)}</p>
                  <p className="mt-1 text-[0.71875rem] text-stone-500">
                    this week
                    {prevWeek > 0 && (
                      <>
                        {" · "}
                        {weekTotal >= prevWeek ? "+" : "−"}
                        {Math.abs(Math.round(((weekTotal - prevWeek) / prevWeek) * 100))}% vs last week
                      </>
                    )}
                  </p>
                </div>
              )}
            </div>
            {anyActivity ? (
              <>
                <div className="mb-6"><ActivityChart days={data.history} /></div>
                <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-stone-100 pt-5">
                  {TOOLS.map((t) => (
                    <div key={t.key} className="min-w-0">
                      <dt className="flex items-center gap-1.5 truncate text-[0.75rem] text-stone-500">
                        <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: t.color }} aria-hidden="true" />
                        {t.title}
                      </dt>
                      <dd className="mt-1 text-[1.25rem] font-medium leading-none tabular-nums text-stone-900">
                        {n(data.history.reduce((s, d) => s + d[t.key], 0))}
                        <span className="ml-1 text-[0.71875rem] font-normal text-stone-400">in 14 days</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-stone-200 bg-stone-50/60 text-center">
                <p className="text-[0.875rem] font-medium text-stone-700">No activity yet</p>
                <p className="mt-1 max-w-xs text-[0.78125rem] text-stone-500">Humanize, scan or write something and your daily usage will show up here.</p>
                <Link href="/dashboard/humanizer" className="mt-4 inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-ink-700 hover:underline">
                  Start with the Humanizer <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            )}
          </Card>

          <div className="space-y-4">
            {/* Plan */}
            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">Your plan</h2>
                <span className="inline-flex items-center gap-1 text-[0.71875rem] text-stone-500">
                  <Clock size={12} aria-hidden="true" /> Resets in {resetsIn(data.resetsInMinutes)}
                </span>
              </div>
              <p className="mt-3 text-[1.625rem] font-medium leading-none text-stone-900">{plan.name}</p>
              <p className="mt-2 text-[0.78125rem] text-stone-500">
                {plan.paid
                  ? plan.renews && plan.renewsAt
                    ? `Renews on ${longDate(plan.renewsAt)}`
                    : plan.expiresAt
                      ? `Active until ${longDate(plan.expiresAt)}`
                      : "Active"
                  : "Free forever, with daily limits"}
              </p>
              <ul className="mt-4 space-y-1.5 text-[0.78125rem] text-stone-600">
                <li className="flex justify-between"><span>Humanizer</span><span className="tabular-nums text-stone-900">{n(usage.humanize.limit)}/day</span></li>
                <li className="flex justify-between"><span>AI scans</span><span className="tabular-nums text-stone-900">{n(usage.scan.limit)}/day</span></li>
                <li className="flex justify-between"><span>AI Writer</span><span className="tabular-nums text-stone-900">{n(usage.write.limit)}/day</span></li>
                <li className="flex justify-between"><span>Words per input</span><span className="tabular-nums text-stone-900">{n(plan.wordsPerInput)}</span></li>
              </ul>

              {data.nextPlan ? (
                <Link
                  href="/dashboard/billing"
                  className="mt-5 block rounded-xl bg-ink-700 p-4 text-white transition-colors hover:bg-ink-800"
                >
                  <span className="flex items-center justify-between text-[0.84375rem] font-semibold">
                    Upgrade to {data.nextPlan.name}
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                  <span className="mt-1 block text-[0.75rem] leading-relaxed text-ink-100">
                    {n(data.nextPlan.humanize)} rewrites, {n(data.nextPlan.scans)} scans and {n(data.nextPlan.writes)} messages a day, up to{" "}
                    {n(data.nextPlan.words)} words each. From ${(data.nextPlan.priceMonth / 100).toFixed(data.nextPlan.priceMonth % 100 ? 2 : 0)}/month.
                  </span>
                </Link>
              ) : (
                <Link href="/dashboard/billing" className="mt-5 inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-ink-700 hover:underline">
                  Plan &amp; billing <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
            </Card>

            {/* Affiliate */}
            {data.affiliate && (
              <Link
                href="/affiliate"
                className="group flex items-start gap-3 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition hover:border-stone-300"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Gift size={17} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.875rem] font-semibold text-stone-900">
                    {data.affiliate === "active" ? "Affiliate dashboard" : "Join the affiliate program"}
                  </span>
                  <span className="mt-0.5 block text-[0.78125rem] leading-relaxed text-stone-500">
                    {data.affiliate === "active"
                      ? "See your clicks, sign-ups, sales and earnings."
                      : "Share your link and earn a commission on every payment from people you refer."}
                  </span>
                </span>
                <ArrowUpRight size={17} className="mt-0.5 text-stone-300 transition group-hover:text-stone-600" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
