import Link from "next/link";
import { Laptop, Smartphone } from "lucide-react";
import { revokeSession } from "@/app/actions/admin";
import type { SessionRow } from "@/lib/admin/queries";
import { describeDevice, formatDateTime } from "@/lib/admin/format";
import { ActionButton } from "./actions-ui";
import { Badge, Time } from "./ui";

const isMobile = (ua: string | null) => !!ua && /Mobile|Android|iPhone|iPad/.test(ua);

/** Signed-in devices, each with a "Sign out" button. Set showUser to list sessions across users. */
export default function SessionList({
  sessions,
  showUser = false,
  currentUserId,
}: {
  sessions: SessionRow[];
  showUser?: boolean;
  currentUserId?: string;
}) {
  return (
    <ul className="divide-y divide-stone-100">
      {sessions.map((s) => {
        const Icon = isMobile(s.user_agent) ? Smartphone : Laptop;
        return (
          <li key={s.token_hash} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-500">
              <Icon size={17} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 basis-48">
              {showUser ? (
                <Link href={`/admin/users/${s.user_id}`} className="block truncate text-[0.84375rem] font-medium text-stone-900 hover:underline">
                  {s.name} <span className="font-normal text-stone-500">· {s.email}</span>
                </Link>
              ) : null}
              <p className={`truncate text-[0.8125rem] ${showUser ? "text-stone-600" : "font-medium text-stone-900"}`}>
                {describeDevice(s.user_agent)}
                {s.ip && <span className="text-stone-500"> · {s.ip}</span>}
              </p>
              <p className="mt-0.5 text-[0.75rem] text-stone-500">
                Signed in <Time value={s.created_at} /> · active <Time value={s.last_seen_at} /> ·{" "}
                <span title={formatDateTime(s.expires_at)}>expires <Time value={s.expires_at} /></span>
              </p>
            </div>
            {currentUserId === s.user_id && <Badge tone="ink">You</Badge>}
            <ActionButton
              action={revokeSession}
              fields={{ session: s.token_hash }}
              size="sm"
              variant="secondary"
              confirm={{
                title: "Sign out this device?",
                body: (
                  <>
                    <strong className="text-stone-900">{s.email}</strong> will be signed out of{" "}
                    {describeDevice(s.user_agent)}. They can sign in again unless their account is suspended.
                  </>
                ),
                confirmLabel: "Sign out device",
              }}
            >
              Sign out
            </ActionButton>
          </li>
        );
      })}
    </ul>
  );
}
