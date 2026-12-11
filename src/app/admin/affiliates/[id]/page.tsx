import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ban, Check, CheckCircle2, Link2, RotateCcw, Trash2, Users, X } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { UUID_RE } from "@/lib/admin/queries";
import { formatNumber } from "@/lib/admin/format";
import { siteUrl } from "@/lib/billing/http";
import {
  customTerms,
  getAffiliate,
  getAffiliateStats,
  getProgram,
  listCommissions,
  listLinks,
  listPayouts,
  listReferrals,
  syncCommissions,
} from "@/lib/affiliate/server";
import {
  AFFILIATE_STATUS_LABELS,
  COMMISSION_STATUS_LABELS,
  DESTINATIONS,
  money,
  PAYOUT_STATUS_LABELS,
} from "@/lib/affiliate/shared";
import { adminSetLink, approveMatured, deleteAffiliate, setAffiliateStatus, setCommissionStatus } from "@/app/actions/affiliate-admin";
import { ActionButton } from "@/components/admin/actions-ui";
import { Avatar, Badge, Card, EmptyState, Time } from "@/components/admin/ui";
import { AdjustmentForm, AdminLinkForm, PayNowForm, PayoutProcessForm, TermsForm } from "@/components/admin/AffiliateForms";
import { COMMISSION_TONE, PAYOUT_TONE, STATUS_TONE } from "@/components/admin/AffiliateTabs";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const a = UUID_RE.test(id) ? await getAffiliate(id) : null;
  return { title: a ? `${a.name} · Affiliate` : "Affiliate not found" };
}

const destLabel = (p: string) => DESTINATIONS.find((d) => d.path === p)?.label ?? p;

export default async function AdminAffiliatePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  await syncCommissions();
  const a = await getAffiliate(id);
  if (!a) notFound();

  const [stats, links, referrals, commissions, payouts, program, site] = await Promise.all([
    getAffiliateStats(a.id),
    listLinks(a.id),
    listReferrals(a.id, 1, 50),
    listCommissions(a.id, { pageSize: 50 }),
    listPayouts(a.id),
    getProgram(),
    siteUrl(),
  ]);
  const field = { affiliateId: a.id };
  const matured = commissions.rows.filter((c) => c.status === "pending" && new Date(c.available_at) <= new Date()).length;

  const statusButtons = (
    <div className="flex flex-wrap gap-2">
      {a.status === "pending" && (
        <>
          <ActionButton action={setAffiliateStatus} fields={{ ...field, status: "active" }} variant="primary" size="sm">
            <Check size={14} /> Approve
          </ActionButton>
          <ActionButton action={setAffiliateStatus} fields={{ ...field, status: "rejected" }} size="sm">
            <X size={14} /> Reject
          </ActionButton>
        </>
      )}
      {a.status === "active" && (
        <ActionButton
          action={setAffiliateStatus}
          fields={{ ...field, status: "suspended" }}
          size="sm"
          variant="danger-outline"
          confirm={{
            title: `Suspend ${a.name}?`,
            body: "Their links stop tracking, new sales earn nothing and they can't request payouts. Existing commissions are kept. You can undo this.",
            confirmLabel: "Suspend",
            danger: true,
          }}
        >
          <Ban size={14} /> Suspend
        </ActionButton>
      )}
      {(a.status === "suspended" || a.status === "rejected") && (
        <ActionButton action={setAffiliateStatus} fields={{ ...field, status: "active" }} size="sm">
          <RotateCcw size={14} /> {a.status === "rejected" ? "Approve" : "Reactivate"}
        </ActionButton>
      )}
    </div>
  );

  return (
    <>
      <Link href="/admin/affiliates" className="inline-flex items-center gap-1.5 text-[0.8125rem] text-stone-500 hover:text-stone-900">
        <ArrowLeft size={14} /> All affiliates
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={a.name} email={a.email} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[1.75rem] font-medium leading-tight text-stone-900">{a.name}</h1>
            <Badge tone={STATUS_TONE[a.status]}>{AFFILIATE_STATUS_LABELS[a.status]}</Badge>
          </div>
          <p className="truncate text-[0.875rem] text-stone-500">
            {a.email} ·{" "}
            <Link href={`/admin/users/${a.user_id}`} className="text-ink-700 hover:underline">
              User account
            </Link>{" "}
            · applied <Time value={a.created_at} />
          </p>
        </div>
        {statusButtons}
      </div>

      {a.application_note && (
        <div className="rounded-xl border border-stone-200 bg-white p-4 text-[0.84375rem] text-stone-700">
          <p className="text-[0.75rem] font-medium uppercase tracking-wider text-stone-500">Application</p>
          <p className="mt-1 whitespace-pre-wrap">{a.application_note}</p>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-stone-200 bg-stone-200 sm:grid-cols-4">
        {[
          { label: "Clicks", value: formatNumber(stats.clicks), sub: `${formatNumber(stats.clicks30)} in 30 days` },
          { label: "Sign-ups", value: formatNumber(stats.signups), sub: `${formatNumber(stats.signups30)} in 30 days` },
          { label: "Paying customers", value: formatNumber(stats.customers), sub: `${money(stats.salesCents)} in sales` },
          { label: "Earned", value: money(stats.earnedCents), sub: `${money(stats.paidCents)} paid` },
          { label: "On hold", value: money(stats.pendingCents), sub: `${program.holdDays}-day hold` },
          { label: "Ready to pay", value: money(stats.balanceCents), sub: "Not yet requested" },
          { label: "Requested", value: money(stats.requestedCents), sub: "Waiting for you" },
          {
            label: "Conversion",
            value: stats.clicks ? `${((stats.signups / stats.clicks) * 100).toFixed(1)}%` : "—",
            sub: "Clicks to sign-ups",
          },
        ].map((s) => (
          <div key={s.label} className="bg-white px-5 py-4">
            <dt className="text-[0.75rem] text-stone-500">{s.label}</dt>
            <dd className="mt-1 text-[1rem] font-medium tabular-nums text-stone-900">{s.value}</dd>
            <dd className="text-[0.71875rem] text-stone-500">{s.sub}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="min-w-0 space-y-6 lg:col-span-3">
          <Card title="Links" description={`Anyone who clicks a link and signs up within ${program.cookieDays} days is credited to this affiliate.`} padded={false}>
            {links.length === 0 ? (
              <EmptyState icon={Link2} title="No links yet">Approving the affiliate creates their first link.</EmptyState>
            ) : (
              <ul className="divide-y divide-stone-100">
                {links.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <code className={`text-[0.8125rem] ${l.active ? "text-stone-900" : "text-stone-400 line-through"}`}>
                          {site.replace(/^https?:\/\//, "")}/r/{l.code}
                        </code>
                        {!l.active && <Badge>Off</Badge>}
                      </p>
                      <p className="text-[0.75rem] text-stone-500">
                        {l.label ? `${l.label} · ` : ""}→ {destLabel(l.destination)} · {formatNumber(l.clicks)} clicks · {formatNumber(l.signups)} sign-ups ·{" "}
                        {formatNumber(l.customers)} customers · {money(l.earned_cents)}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <ActionButton action={adminSetLink} fields={{ linkId: l.id, op: l.active ? "disable" : "enable" }} size="sm" variant="ghost">
                        {l.active ? "Turn off" : "Turn on"}
                      </ActionButton>
                      <ActionButton
                        action={adminSetLink}
                        fields={{ linkId: l.id, op: "delete" }}
                        size="sm"
                        variant="ghost"
                        confirm={{
                          title: `Delete /r/${l.code}?`,
                          body: "The link stops working and its click history is deleted. Customers it brought in stay credited to the affiliate.",
                          confirmLabel: "Delete link",
                          danger: true,
                        }}
                      >
                        <Trash2 size={14} />
                      </ActionButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-stone-100 px-5 py-4">
              <AdminLinkForm affiliateId={a.id} />
            </div>
          </Card>

          <Card
            title="Commissions"
            description="Sales are held, then become ready to pay. You can approve early, reject, or put one back on hold."
            padded={false}
            action={
              matured > 0 ? (
                <ActionButton action={approveMatured} fields={field} size="sm">
                  <CheckCircle2 size={14} /> Approve {matured} past hold
                </ActionButton>
              ) : undefined
            }
          >
            {commissions.rows.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="No commissions yet" />
            ) : (
              <ul className="divide-y divide-stone-100">
                {commissions.rows.map((c) => {
                  const locked = c.status === "paid" || !!c.payout_id;
                  return (
                    <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-[0.84375rem]">
                          <span className={`font-medium tabular-nums ${c.amount_cents < 0 ? "text-rose-700" : "text-stone-900"}`}>{money(c.amount_cents)}</span>
                          <Badge tone={COMMISSION_TONE[c.status]}>{COMMISSION_STATUS_LABELS[c.status]}</Badge>
                          {c.payout_status === "requested" && <Badge tone="amber">In payout request</Badge>}
                        </p>
                        <p className="text-[0.75rem] text-stone-500">
                          {c.kind === "sale" ? (
                            <>
                              {c.rate_label} of {money(c.sale_cents ?? 0)} · {c.customer_email ?? "deleted user"} · {c.plan_id}
                              {c.renewal ? " renewal" : ""} {c.payment_ref && `· ${c.payment_ref}`}
                            </>
                          ) : (
                            <>Adjustment · {c.note}</>
                          )}{" "}
                          · <Time value={c.created_at} />
                          {c.status === "pending" && (
                            <>
                              {" "}
                              · releases <Time value={c.available_at} />
                            </>
                          )}
                          {c.kind === "sale" && c.note && ` · ${c.note}`}
                        </p>
                      </div>
                      {!locked && (
                        <div className="flex gap-1">
                          {c.status !== "approved" && (
                            <ActionButton action={setCommissionStatus} fields={{ commissionId: c.id, status: "approved" }} size="sm" variant="ghost">
                              Approve
                            </ActionButton>
                          )}
                          {c.status === "approved" && (
                            <ActionButton action={setCommissionStatus} fields={{ commissionId: c.id, status: "pending" }} size="sm" variant="ghost">
                              Hold
                            </ActionButton>
                          )}
                          {c.status !== "rejected" && (
                            <ActionButton
                              action={setCommissionStatus}
                              fields={{ commissionId: c.id, status: "rejected" }}
                              size="sm"
                              variant="ghost"
                              confirm={{
                                title: `Reject this ${money(c.amount_cents)} commission?`,
                                body: "Use this for refunds, chargebacks or rule breaks. It won't be paid. You can approve it again later.",
                                confirmLabel: "Reject",
                                danger: true,
                              }}
                            >
                              Reject
                            </ActionButton>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {commissions.total > commissions.rows.length && (
              <p className="border-t border-stone-100 px-5 py-2.5 text-[0.75rem] text-stone-500">Showing the latest {commissions.rows.length} of {commissions.total}.</p>
            )}
          </Card>

          <Card title="Referred customers" description="People who signed up through this affiliate." padded={false}>
            {referrals.rows.length === 0 ? (
              <EmptyState icon={Users} title="No sign-ups yet" />
            ) : (
              <ul className="divide-y divide-stone-100">
                {referrals.rows.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-x-4 px-5 py-2.5 text-[0.8125rem]">
                    <Link href={`/admin/users/${r.id}`} className="min-w-0 flex-1 truncate font-medium text-stone-900 hover:underline">
                      {r.email}
                    </Link>
                    <span className="text-stone-500">{r.link_code ? `/r/${r.link_code}` : "added by admin"}</span>
                    <span className="text-stone-500">
                      <Time value={r.referred_at} />
                    </span>
                    {r.paid_plan ? <Badge tone="green">{r.plan_id}</Badge> : <Badge>free</Badge>}
                    <span className="w-20 text-right tabular-nums text-stone-700">{money(r.earned_cents)}</span>
                  </li>
                ))}
              </ul>
            )}
            {referrals.total > referrals.rows.length && (
              <p className="border-t border-stone-100 px-5 py-2.5 text-[0.75rem] text-stone-500">Showing the latest {referrals.rows.length} of {referrals.total}.</p>
            )}
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card title="Commission and payout details">
            <TermsForm
              affiliateId={a.id}
              custom={a.custom_terms}
              terms={customTerms(a)}
              programTerms={program.terms}
              adminNote={a.admin_note}
              payoutMethod={a.payout_method}
              payoutDetails={a.payout_details}
              payoutMethods={program.payoutMethods}
            />
          </Card>

          <Card title="Payouts" description={`Ready to pay: ${money(stats.balanceCents)}.`} padded={false}>
            <div className="border-b border-stone-100 px-5 py-4">
              <p className="mb-2 text-[0.78125rem] text-stone-500">Paid them outside a request? Record it here; it covers everything ready to pay.</p>
              <PayNowForm affiliateId={a.id} balanceCents={stats.balanceCents} />
            </div>
            {payouts.length === 0 ? (
              <p className="px-5 py-4 text-[0.8125rem] text-stone-500">No payouts yet.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {payouts.map((p) => (
                  <li key={p.id} className="space-y-2 px-5 py-3">
                    <p className="flex flex-wrap items-center gap-2 text-[0.84375rem]">
                      <span className="font-medium tabular-nums text-stone-900">{money(p.amount_cents)}</span>
                      <Badge tone={PAYOUT_TONE[p.status]}>{PAYOUT_STATUS_LABELS[p.status]}</Badge>
                      <span className="text-[0.75rem] text-stone-500">
                        <Time value={p.processed_at ?? p.requested_at} />
                      </span>
                    </p>
                    <p className="break-all text-[0.75rem] text-stone-500">
                      {p.method} · {p.details || "no details"}
                      {p.reference && ` · ref ${p.reference}`}
                      {p.admin_note && ` · ${p.admin_note}`}
                    </p>
                    {p.status === "requested" && <PayoutProcessForm payoutId={p.id} />}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Bonus or deduction" description="Adds straight to the balance (ready to pay). Use a minus for deductions.">
            <AdjustmentForm affiliateId={a.id} />
          </Card>

          <Card title="Delete affiliate">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-xs text-[0.78125rem] text-stone-500">
                Deletes their links, commissions and payout history. Their user account stays. Prefer Suspend if you may need the history.
              </p>
              <ActionButton
                action={deleteAffiliate}
                fields={field}
                size="sm"
                variant="danger-outline"
                confirm={{
                  title: "Delete this affiliate?",
                  body: "This can't be undone. Customers they referred will no longer be credited to anyone.",
                  confirmLabel: "Delete affiliate",
                  danger: true,
                  typeToConfirm: a.email,
                }}
              >
                <Trash2 size={14} /> Delete
              </ActionButton>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
