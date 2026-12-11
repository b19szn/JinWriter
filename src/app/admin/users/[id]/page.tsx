import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  ShieldOff,
  Ban,
  RotateCcw,
  Unlock,
  LogOut,
  Trash2,
  MonitorSmartphone,
  ScrollText,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { getUser, listAudit, listSessions } from "@/lib/admin/queries";
import { auditLabel } from "@/lib/admin/audit";
import { formatDate, formatDateTime } from "@/lib/admin/format";
import { deleteUser, setAdminRole, setSuspended, signOutEverywhere, unlockUser } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/actions-ui";
import SessionList from "@/components/admin/SessionList";
import { PasswordForm, ProfileForm } from "@/components/admin/UserEditForms";
import { Avatar, Badge, Card, EmptyState, Time, UserBadges } from "@/components/admin/ui";
import { getEntitlement } from "@/lib/billing/entitlements";
import { getPlans } from "@/lib/billing/plans";
import { listPayments } from "@/lib/admin/billing-queries";
import { formatUsd, STATUS_LABELS } from "@/lib/billing/shared";
import { methodLabel, STATUS_TONE } from "@/lib/billing/display";
import UserPlanForm from "@/components/admin/UserPlanForm";
import { db } from "@/lib/db";
import { addAffiliate } from "@/app/actions/affiliate-admin";
import { ReferrerForm } from "@/components/admin/AffiliateForms";
import { AFFILIATE_STATUS_LABELS, type AffiliateStatus } from "@/lib/affiliate/shared";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const user = await getUser((await params).id);
  return { title: user ? user.name : "User not found" };
}

function ActionRow({
  title,
  description,
  children,
}: {
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-[0.84375rem] font-medium text-stone-900">{title}</p>
        <p className="mt-0.5 text-[0.78125rem] leading-relaxed text-stone-500">{description}</p>
      </div>
      {children}
    </div>
  );
}

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const user = await getUser(id);
  if (!user) notFound();

  const [{ rows: sessions }, { rows: history }, ent, plans, { rows: payments }, [aff]] = await Promise.all([
    listSessions({ userId: user.id, pageSize: 50 }),
    listAudit({ targetId: user.id, pageSize: 15 }),
    getEntitlement(user.id),
    getPlans(),
    listPayments({ userId: user.id, pageSize: 8 }),
    db()<
      {
        own_id: string | null;
        own_status: AffiliateStatus | null;
        ref_id: string | null;
        ref_name: string | null;
        ref_email: string | null;
        ref_code: string | null;
        referred_at: Date | null;
      }[]
    >`
      select own.id as own_id, own.status as own_status, ra.id as ref_id, ru.name as ref_name, ru.email as ref_email,
             rl.code as ref_code, u.referred_at
      from users u
      left join affiliates own on own.user_id = u.id
      left join affiliates ra on ra.id = u.referred_by
      left join users ru on ru.id = ra.user_id
      left join affiliate_links rl on rl.id = u.referred_link_id
      where u.id = ${user.id}
    `,
  ]);
  const sourceLabel = !ent.paid
    ? "No paid plan"
    : ent.source === "admin"
      ? "Given by an admin"
      : ent.source?.startsWith("stripe:")
        ? "Stripe subscription"
        : ent.source?.startsWith("paddle:")
          ? "Paddle subscription"
          : "One-time payment";
  const isSelf = user.id === admin.id;
  const locked = !!user.locked_until && new Date(user.locked_until) > new Date();
  const field = { userId: user.id };

  return (
    <>
      <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-[0.8125rem] text-stone-500 hover:text-stone-900">
        <ArrowLeft size={14} /> All users
      </Link>

      {/* Profile header */}
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.name} email={user.email} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[1.75rem] font-medium leading-tight text-stone-900">{user.name}</h1>
            {isSelf && <span className="text-[0.8125rem] text-stone-500">(you)</span>}
          </div>
          <p className="truncate text-[0.875rem] text-stone-500">{user.email}</p>
          <div className="mt-2">
            <UserBadges user={user} />
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-stone-200 bg-stone-200 sm:grid-cols-4">
        {[
          { label: "Joined", value: <span title={formatDateTime(user.created_at)}>{formatDate(user.created_at)}</span> },
          { label: "Last active", value: <Time value={user.last_seen_at} /> },
          { label: "Signed-in devices", value: user.session_count },
          {
            label: "Failed sign-ins",
            value: locked ? (
              <span className="text-amber-700">
                Locked until <Time value={user.locked_until} />
              </span>
            ) : (
              user.failed_logins
            ),
          },
        ].map((s) => (
          <div key={s.label} className="bg-white px-5 py-4">
            <dt className="text-[0.75rem] text-stone-500">{s.label}</dt>
            <dd className="mt-1 text-[0.9375rem] font-medium tabular-nums text-stone-900">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card title="Access" description="Changes apply immediately and are recorded in the audit log.">
            <div className="divide-y divide-stone-100">
              <ActionRow
                title={user.is_admin ? "Admin access" : "Make admin"}
                description={
                  user.is_admin
                    ? isSelf
                      ? "You can't remove your own admin access. Ask another admin."
                      : "Can open this admin panel and manage every user and setting."
                    : "Give full access to this admin panel. Only do this for people you trust."
                }
              >
                {user.is_admin ? (
                  !isSelf && (
                    <ActionButton
                      action={setAdminRole}
                      fields={{ ...field, makeAdmin: "false" }}
                      size="sm"
                      confirm={{
                        title: "Remove admin access?",
                        body: <>{user.email} will lose access to the admin panel straight away.</>,
                        confirmLabel: "Remove admin",
                      }}
                    >
                      <ShieldOff size={14} /> Remove admin
                    </ActionButton>
                  )
                ) : (
                  <ActionButton
                    action={setAdminRole}
                    fields={{ ...field, makeAdmin: "true" }}
                    size="sm"
                    confirm={{
                      title: "Make this user an admin?",
                      body: (
                        <>
                          <strong className="text-stone-900">{user.email}</strong> will be able to manage all users,
                          sessions and site settings, including other admins.
                        </>
                      ),
                      confirmLabel: "Make admin",
                    }}
                  >
                    <ShieldCheck size={14} /> Make admin
                  </ActionButton>
                )}
              </ActionRow>

              {!isSelf && (
                <ActionRow
                  title={user.suspended_at ? "Account suspended" : "Suspend account"}
                  description={
                    user.suspended_at ? (
                      <>
                        Suspended <Time value={user.suspended_at} />. They can&apos;t sign in until restored.
                      </>
                    ) : (
                      "Signs them out everywhere and blocks sign-in. Their data is kept and you can undo this."
                    )
                  }
                >
                  {user.suspended_at ? (
                    <ActionButton action={setSuspended} fields={{ ...field, suspend: "false" }} size="sm">
                      <RotateCcw size={14} /> Restore
                    </ActionButton>
                  ) : (
                    <ActionButton
                      action={setSuspended}
                      fields={{ ...field, suspend: "true" }}
                      size="sm"
                      variant="danger-outline"
                      confirm={{
                        title: "Suspend this account?",
                        body: (
                          <>
                            <strong className="text-stone-900">{user.email}</strong> will be signed out of every device
                            and won&apos;t be able to sign in until you restore the account.
                          </>
                        ),
                        confirmLabel: "Suspend",
                        danger: true,
                      }}
                    >
                      <Ban size={14} /> Suspend
                    </ActionButton>
                  )}
                </ActionRow>
              )}

              {(locked || user.failed_logins > 0) && (
                <ActionRow
                  title="Sign-in lock"
                  description={
                    locked
                      ? "Locked after too many wrong passwords. Unlock to let them try again now."
                      : `${user.failed_logins} recent failed attempt${user.failed_logins === 1 ? "" : "s"}. Reset the counter.`
                  }
                >
                  <ActionButton action={unlockUser} fields={field} size="sm">
                    <Unlock size={14} /> {locked ? "Unlock" : "Reset"}
                  </ActionButton>
                </ActionRow>
              )}

              {(isSelf || user.session_count > 0) && (
              <ActionRow
                title="Sign out everywhere"
                description={
                  isSelf
                    ? "Ends all your sessions, including this one."
                    : `Ends all ${user.session_count} signed-in session${user.session_count === 1 ? "" : "s"}. They can sign in again.`
                }
              >
                <ActionButton
                  action={signOutEverywhere}
                  fields={field}
                  size="sm"
                  confirm={{
                    title: isSelf ? "Sign yourself out everywhere?" : "Sign out of every device?",
                    body: isSelf
                      ? "You'll be taken to the sign-in page."
                      : `${user.email} will be signed out on all devices.`,
                    confirmLabel: "Sign out everywhere",
                  }}
                >
                  <LogOut size={14} /> Sign out all
                </ActionButton>
              </ActionRow>
              )}
            </div>
          </Card>

          <Card
            title="Plan & payments"
            padded={false}
            action={
              <Link href={`/admin/payments?q=${encodeURIComponent(user.email)}`} className="text-[0.78125rem] font-medium text-ink-700 hover:underline">
                All payments
              </Link>
            }
          >
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-stone-100 px-5 py-4">
              <div>
                <p className="text-[0.75rem] text-stone-500">Plan</p>
                <p className="mt-0.5 flex items-center gap-2 text-[0.9375rem] font-medium text-stone-900">
                  {ent.plan.name}
                  {ent.subscription && (
                    <Badge tone={ent.subscription.cancel_at_period_end ? "amber" : "green"}>
                      {ent.subscription.cancel_at_period_end ? "Not renewing" : "Auto-renews"}
                    </Badge>
                  )}
                </p>
              </div>
              <div>
                <p className="text-[0.75rem] text-stone-500">{ent.subscription ? "Current period ends" : "Access until"}</p>
                <p className="mt-0.5 text-[0.875rem] text-stone-900">
                  {ent.subscription?.current_period_end
                    ? formatDate(ent.subscription.current_period_end)
                    : ent.paid
                      ? ent.expiresAt
                        ? formatDate(ent.expiresAt)
                        : "No end date"
                      : "—"}
                </p>
              </div>
              <div>
                <p className="text-[0.75rem] text-stone-500">Source</p>
                <p className="mt-0.5 text-[0.875rem] text-stone-900">{sourceLabel}</p>
              </div>
            </div>
            {payments.length ? (
              <ul className="divide-y divide-stone-100">
                {payments.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/payments/${p.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5 text-[0.8125rem] hover:bg-stone-50">
                      <span className="w-24 text-stone-500">
                        <Time value={p.created_at} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-stone-800">
                        {p.plan_name ?? p.plan_id} · {methodLabel(p)}
                      </span>
                      <span className="font-medium tabular-nums text-stone-900">{formatUsd(p.amount_cents)}</span>
                      <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABELS[p.status]}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-4 text-[0.8125rem] text-stone-500">No payments yet.</p>
            )}
          </Card>

          <Card
            title="Signed-in devices"
            description="Where this account is signed in right now."
            padded={false}
          >
            {sessions.length ? (
              <SessionList sessions={sessions} />
            ) : (
              <EmptyState icon={MonitorSmartphone} title="Not signed in anywhere" />
            )}
          </Card>

          <Card title="History" description="Admin actions on this account." padded={false}>
            {history.length ? (
              <ul className="divide-y divide-stone-100">
                {history.map((h) => (
                  <li key={h.id} className="flex items-start justify-between gap-3 px-5 py-3 text-[0.8125rem]">
                    <div className="min-w-0">
                      <p className="font-medium text-stone-900">{auditLabel(h.action)}</p>
                      <p className="mt-0.5 truncate text-[0.75rem] text-stone-500">by {h.actor_email}</p>
                    </div>
                    <span className="shrink-0 text-[0.75rem] text-stone-500">
                      <Time value={h.created_at} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={ScrollText} title="No admin changes yet" />
            )}
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card title="Change plan" description="Give or remove a plan by hand, e.g. for a refund or a gift.">
            <UserPlanForm
              userId={user.id}
              plans={plans.map((p) => ({ id: p.id, name: p.name }))}
              currentPlanId={ent.plan.id}
              hasSubscription={Boolean(ent.subscription && !ent.subscription.cancel_at_period_end)}
            />
          </Card>

          <Card title="Affiliate">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[0.8125rem] text-stone-600">
                  {aff?.own_id ? (
                    <>
                      This user is an affiliate ({AFFILIATE_STATUS_LABELS[aff.own_status!]}).{" "}
                      <Link href={`/admin/affiliates/${aff.own_id}`} className="font-medium text-ink-700 hover:underline">
                        Open affiliate
                      </Link>
                    </>
                  ) : (
                    "Not an affiliate."
                  )}
                </p>
                {!aff?.own_id && (
                  <ActionButton action={addAffiliate} fields={{ email: user.email }} size="sm">
                    Make affiliate
                  </ActionButton>
                )}
              </div>
              <div className="border-t border-stone-100 pt-4">
                <p className="mb-2 text-[0.8125rem] text-stone-600">
                  {aff?.ref_id ? (
                    <>
                      Referred by{" "}
                      <Link href={`/admin/affiliates/${aff.ref_id}`} className="font-medium text-ink-700 hover:underline">
                        {aff.ref_name}
                      </Link>
                      {aff.ref_code ? ` via /r/${aff.ref_code}` : " (set by an admin)"}
                      {aff.referred_at && (
                        <>
                          , <Time value={aff.referred_at} />
                        </>
                      )}
                      .
                    </>
                  ) : (
                    "Not referred by an affiliate."
                  )}
                </p>
                <ReferrerForm userId={user.id} current={aff?.ref_code ?? aff?.ref_email ?? ""} />
              </div>
            </div>
          </Card>

          <Card title="Profile">
            <ProfileForm userId={user.id} name={user.name} email={user.email} />
          </Card>

          <Card title="Set a new password">
            <PasswordForm userId={user.id} isSelf={isSelf} />
          </Card>

          {!isSelf && (
            <section className="rounded-xl border border-rose-200 bg-white">
              <div className="border-b border-rose-100 px-5 py-4">
                <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-rose-800">Danger zone</h2>
              </div>
              <div className="p-5">
                <p className="text-[0.78125rem] leading-relaxed text-stone-600">
                  Permanently deletes this account and signs it out everywhere. This can&apos;t be undone. To block
                  access but keep the account, suspend it instead.
                </p>
                <div className="mt-4">
                  <ActionButton
                    action={deleteUser}
                    fields={field}
                    size="sm"
                    variant="danger"
                    confirm={{
                      title: "Delete this account permanently?",
                      body: (
                        <>
                          <strong className="text-stone-900">{user.name}</strong> ({user.email}) and all of their sessions
                          will be removed. This can&apos;t be undone.
                        </>
                      ),
                      confirmLabel: "Delete account",
                      danger: true,
                      typeToConfirm: user.email,
                    }}
                  >
                    <Trash2 size={14} /> Delete account
                  </ActionButton>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
