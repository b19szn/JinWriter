import Link from "next/link";
import { BadgeDollarSign, Clock, Handshake, MousePointerClick, UserPlus, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import {
  effectiveTerms,
  getAffiliateByUser,
  getAffiliateStats,
  getDailyActivity,
  getProgram,
  listLinks,
  releaseMatured,
} from "@/lib/affiliate/server";
import { money, termsLabel } from "@/lib/affiliate/shared";
import { siteUrl } from "@/lib/billing/http";
import { formatNumber } from "@/lib/admin/format";
import { Card, StatCard } from "@/components/admin/ui";
import SignupsChart from "@/components/admin/SignupsChart";
import { ApplyForm, CopyLink } from "@/components/affiliate/AffiliateForms";

export const metadata = { title: "Overview" };

function Gate({ icon: Icon, title, children }: { icon: typeof Handshake; title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-stone-200 bg-white p-8 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-50 text-ink-700">
        <Icon size={20} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-[26px] font-medium leading-tight text-stone-900">{title}</h1>
      <div className="mt-3 space-y-4 text-[14px] leading-relaxed text-stone-600">{children}</div>
    </div>
  );
}

export default async function AffiliateHome() {
  const user = await requireUser();
  const [aff, program] = await Promise.all([getAffiliateByUser(user.id), getProgram()]);

  if (!aff) {
    return program.applicationsOpen ? (
      <Gate icon={Handshake} title="Become a JinWriter affiliate">
        <p>
          Earn <strong className="text-stone-900">{termsLabel(program.terms)}</strong> for every customer you refer. Share your
          link, and we credit you for anyone who signs up within {program.cookieDays} days of clicking it.
        </p>
        <ApplyForm terms={program.termsText} />
      </Gate>
    ) : (
      <Gate icon={Handshake} title="The affiliate program is invite-only">
        <p>We&apos;re not taking applications right now. If we&apos;ve invited you, ask us to activate your account.</p>
        <Link href="/dashboard" className="inline-block font-medium text-ink-700 hover:underline">
          Back to JinWriter
        </Link>
      </Gate>
    );
  }
  if (aff.status === "pending") {
    return (
      <Gate icon={Clock} title="Your application is being reviewed">
        <p>Thanks for applying. We&apos;ll activate your affiliate dashboard as soon as it&apos;s approved.</p>
      </Gate>
    );
  }
  if (aff.status !== "active") {
    return (
      <Gate icon={Handshake} title={aff.status === "rejected" ? "Your application wasn't approved" : "Your affiliate account is paused"}>
        <p>
          {aff.status === "rejected"
            ? "Thanks for your interest. Your application wasn't approved this time."
            : "Your links aren't tracking right now and payouts are on hold. Contact support if you have questions."}
        </p>
      </Gate>
    );
  }

  await releaseMatured();
  const [stats, links, activity, site] = await Promise.all([getAffiliateStats(aff.id), listLinks(aff.id), getDailyActivity(aff.id, 30), siteUrl()]);
  const main = links.find((l) => l.active);
  const terms = effectiveTerms(aff, program);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium leading-tight text-stone-900 sm:text-[32px]">Hi {user.name.split(" ")[0]}</h1>
          <p className="mt-1.5 text-[14px] text-stone-500">You earn {termsLabel(terms)}.</p>
        </div>
      </div>

      {!program.enabled && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] text-amber-950">
          The affiliate program is paused. Links still work, but new clicks and sales aren&apos;t being tracked right now.
        </p>
      )}

      {main && (
        <Card title="Your link" description={`Share it anywhere. Sign-ups within ${program.cookieDays} days of a click are credited to you.`}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <CopyLink url={`${site}/r/${main.code}`} />
            </div>
            <Link href="/affiliate/links" className="text-[13px] font-medium text-ink-700 hover:underline">
              Make more links
            </Link>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Clicks · 30 days" value={formatNumber(stats.clicks30)} icon={MousePointerClick} accent="sky" hint={`${formatNumber(stats.clicks)} all time`} />
        <StatCard label="Sign-ups · 30 days" value={formatNumber(stats.signups30)} icon={UserPlus} hint={`${formatNumber(stats.signups)} all time · ${formatNumber(stats.customers)} paying`} />
        <StatCard label="Earned" value={money(stats.earnedCents)} icon={BadgeDollarSign} accent="emerald" hint={`${money(stats.pendingCents)} on hold`} />
        <StatCard
          label="Ready to pay"
          value={money(stats.balanceCents)}
          icon={Wallet}
          accent="amber"
          href="/affiliate/payouts"
          hint={stats.requestedCents ? `${money(stats.requestedCents)} requested` : `${money(stats.paidCents)} paid so far`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Clicks" description="Unique visitors per day, last 30 days (UTC).">
          <SignupsChart data={activity.map((d) => ({ day: d.day, count: d.clicks }))} unit={{ one: "click", many: "clicks", title: "Clicks" }} />
        </Card>
        <Card title="Sign-ups" description="New accounts from your links, last 30 days (UTC).">
          <SignupsChart data={activity.map((d) => ({ day: d.day, count: d.signups }))} />
        </Card>
      </div>

      <Card title="How it works">
        <ol className="grid gap-4 text-[13.5px] text-stone-600 sm:grid-cols-3">
          <li>
            <p className="font-medium text-stone-900">1. Share your links</p>
            <p className="mt-1">Clicks are counted once per visitor per day.</p>
          </li>
          <li>
            <p className="font-medium text-stone-900">2. Earn on sales</p>
            <p className="mt-1">
              When someone you referred pays, you earn {termsLabel(terms)}. It&apos;s held for {program.holdDays} days in case of refunds.
            </p>
          </li>
          <li>
            <p className="font-medium text-stone-900">3. Get paid</p>
            <p className="mt-1">Request a payout once {money(program.minPayoutCents)} is ready.</p>
          </li>
        </ol>
        {program.termsText && <p className="mt-4 whitespace-pre-wrap border-t border-stone-100 pt-4 text-[12.5px] text-stone-500">{program.termsText}</p>}
      </Card>
    </>
  );
}
