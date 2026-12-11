import { KeyRound, Laptop, LogOut, Mail, Smartphone, UserRound } from "lucide-react";
import { db } from "@/lib/db";
import { currentSessionHash, requireUser } from "@/lib/auth/session";
import { describeDevice, formatDate } from "@/lib/admin/format";
import { changePassword, signOutDevice, signOutOtherDevices, updateName } from "@/app/actions/account";
import { ActionForm, Submit, field } from "@/components/billing/forms";
import { Badge, Time } from "@/components/admin/ui";

export const metadata = { title: "Account | JinWriter" };

const card = "rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]";
const label = "mb-1.5 block text-[0.8125rem] font-medium text-stone-700";
const isMobile = (ua: string | null) => !!ua && /Mobile|Android|iPhone|iPad/.test(ua);

function Section({ icon: Icon, title, desc, children }: { icon: typeof UserRound; title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className={card}>
      <div className="flex items-start gap-3 border-b border-stone-100 px-6 py-4">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink-700">
          <Icon size={16} aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-sans text-[0.9375rem] font-semibold tracking-normal text-stone-900">{title}</h2>
          <p className="mt-0.5 text-[0.8125rem] text-stone-500">{desc}</p>
        </div>
      </div>
      <div className="px-6 py-5">{children}</div>
    </section>
  );
}

export default async function AccountPage() {
  const user = await requireUser();
  const [[account], sessions, current] = await Promise.all([
    db()<{ created_at: Date; has_password: boolean; has_google: boolean }[]>`
      select created_at, password_hash is not null as has_password, google_sub is not null as has_google
      from users where id = ${user.id}
    `,
    db()<{ token_hash: string; created_at: Date; last_seen_at: Date; user_agent: string | null; ip: string | null }[]>`
      select token_hash, created_at, last_seen_at, user_agent, ip from sessions
      where user_id = ${user.id} and expires_at > now()
      order by last_seen_at desc
    `,
    currentSessionHash(),
  ]);
  // This device first.
  sessions.sort((a, b) => Number(b.token_hash === current) - Number(a.token_hash === current));
  const others = sessions.filter((s) => s.token_hash !== current).length;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 px-6 py-10 lg:py-14">
        <header className="mb-8">
          <h1 className="text-[2rem] font-medium leading-tight text-stone-900">Account</h1>
          <p className="mt-2 text-[0.9375rem] text-stone-500">
            Your profile, password and signed-in devices. Member since {formatDate(account.created_at)}.
          </p>
        </header>

        <Section icon={UserRound} title="Profile" desc="How you appear in JinWriter.">
          <ActionForm action={updateName} className="space-y-4">
            <div>
              <label htmlFor="name" className={label}>Name</label>
              <input id="name" name="name" defaultValue={user.name} maxLength={80} required autoComplete="name" className={field} />
            </div>
            <div>
              <span className={label}>Email</span>
              <p className="truncate rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-[0.875rem] text-stone-600" title={user.email}>
                {user.email}
              </p>
              <p className="mt-1.5 text-[0.75rem] text-stone-500">Your email can&apos;t be changed here. Contact support if you need to change it.</p>
            </div>
            <Submit pendingText="Saving…">Save changes</Submit>
          </ActionForm>
        </Section>

        <Section icon={Mail} title="Sign-in methods" desc="The ways you can sign in to this account.">
          <ul className="divide-y divide-stone-100">
            <li className="flex items-center justify-between gap-4 py-2.5 first:pt-0">
              <span className="text-[0.875rem] text-stone-800">Email and password</span>
              {account.has_password ? <Badge tone="green">Set up</Badge> : <Badge>Not set</Badge>}
            </li>
            <li className="flex items-center justify-between gap-4 py-2.5 last:pb-0">
              <span className="text-[0.875rem] text-stone-800">Google</span>
              {account.has_google ? <Badge tone="green">Connected</Badge> : <Badge>Not connected</Badge>}
            </li>
          </ul>
          {!account.has_google && (
            <p className="mt-3 text-[0.78125rem] text-stone-500">
              To connect Google, sign out and use Continue with Google with this same email address.
            </p>
          )}
        </Section>

        <Section
          icon={KeyRound}
          title={account.has_password ? "Change password" : "Set a password"}
          desc={
            account.has_password
              ? "Changing your password signs you out on every other device."
              : "You sign in with Google. Set a password to also sign in with your email."
          }
        >
          <ActionForm action={changePassword} className="space-y-4">
            {/* Lets password managers save the new password against this account. */}
            <input type="hidden" name="username" value={user.email} autoComplete="username" />
            {account.has_password && (
              <div>
                <label htmlFor="current" className={label}>Current password</label>
                <input id="current" name="current" type="password" required autoComplete="current-password" className={field} />
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className={label}>New password</label>
                <input id="password" name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={field} />
              </div>
              <div>
                <label htmlFor="confirm" className={label}>Confirm new password</label>
                <input id="confirm" name="confirm" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={field} />
              </div>
            </div>
            <p className="text-[0.75rem] text-stone-500">At least 8 characters.</p>
            <Submit pendingText="Saving…">{account.has_password ? "Change password" : "Set password"}</Submit>
          </ActionForm>
        </Section>

        <Section icon={Laptop} title="Signed-in devices" desc="Sign out anywhere you don't recognise.">
          <ul className="-my-2 divide-y divide-stone-100">
            {sessions.map((s) => {
              const Icon = isMobile(s.user_agent) ? Smartphone : Laptop;
              const here = s.token_hash === current;
              return (
                <li key={s.token_hash} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-500">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="truncate text-[0.84375rem] font-medium text-stone-900">
                      {describeDevice(s.user_agent)}
                      {s.ip && <span className="font-normal text-stone-500"> · {s.ip}</span>}
                    </p>
                    <p className="mt-0.5 text-[0.75rem] text-stone-500">
                      Signed in <Time value={s.created_at} /> · active <Time value={s.last_seen_at} />
                    </p>
                  </div>
                  {here ? (
                    <Badge tone="ink">This device</Badge>
                  ) : (
                    <ActionForm action={signOutDevice} hidden={{ session: s.token_hash }} className="flex flex-col items-end gap-2">
                      <Submit variant="secondary" pendingText="Signing out…">Sign out</Submit>
                    </ActionForm>
                  )}
                </li>
              );
            })}
          </ul>
          {others > 0 && (
            <ActionForm action={signOutOtherDevices} className="mt-4 space-y-3 border-t border-stone-100 pt-4">
              <Submit variant="danger" pendingText="Signing out…">
                <LogOut size={15} aria-hidden="true" />
                Sign out of all other devices
              </Submit>
            </ActionForm>
          )}
        </Section>
      </div>
    </div>
  );
}
