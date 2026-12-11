import Link from "next/link";
import { ScrollText } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { listAudit } from "@/lib/admin/queries";
import { AUDIT_ACTIONS, auditLabel } from "@/lib/admin/audit";
import { formatDateTime } from "@/lib/admin/format";
import { Card, EmptyState, PageHeader, Pagination, Time, pageParam, param } from "@/components/admin/ui";

export const metadata = { title: "Audit log" };

const PAGE_SIZE = 50;

const show = (x: unknown) => (typeof x === "string" ? (x ? `"${x}"` : "(empty)") : JSON.stringify(x));

/** Turn an entry's details into short readable lines, listing only fields that changed. */
function describeDetails(details: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const [key, val] of Object.entries(details ?? {})) {
    if (val && typeof val === "object" && "from" in val && "to" in val) {
      const { from, to } = val as { from: unknown; to: unknown };
      if (from && to && typeof from === "object" && typeof to === "object") {
        // e.g. maintenance: { enabled, message } -> one line per changed field
        const f = from as Record<string, unknown>;
        const t = to as Record<string, unknown>;
        for (const k of new Set([...Object.keys(f), ...Object.keys(t)])) {
          if (JSON.stringify(f[k]) !== JSON.stringify(t[k])) out.push(`${key}.${k}: ${show(f[k])} → ${show(t[k])}`);
        }
      } else {
        out.push(`${key}: ${show(from)} → ${show(to)}`);
      }
    } else {
      out.push(`${key.replace(/([A-Z])/g, " $1").toLowerCase()}: ${typeof val === "string" ? val : JSON.stringify(val)}`);
    }
  }
  return out;
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const action = param(sp.action) in AUDIT_ACTIONS ? param(sp.action) : "";
  const page = pageParam(sp.page);
  const { rows, total } = await listAudit({ action: action || undefined, page, pageSize: PAGE_SIZE });

  const chip = (value: string, label: string) => {
    const active = action === value;
    return (
      <Link
        key={value || "all"}
        href={value ? `/admin/audit?action=${value}` : "/admin/audit"}
        className={`shrink-0 rounded-full px-3 py-1.5 text-[0.78125rem] font-medium transition-colors ${
          active ? "bg-ink-700 text-white" : "text-stone-600 hover:bg-stone-100"
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Every change made in the admin panel: who did it, to whom, and when. Entries can't be edited or deleted from here."
      />

      <Card padded={false}>
        <div className="-mx-1 flex gap-1 overflow-x-auto border-b border-stone-100 p-4">
          {chip("", "All")}
          {Object.entries(AUDIT_ACTIONS).map(([value, label]) => chip(value, label))}
        </div>

        {rows.length ? (
          <>
            <ol className="divide-y divide-stone-100">
              {rows.map((a) => {
                const lines = describeDetails(a.details);
                return (
                  <li key={a.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3.5">
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="text-[0.84375rem] text-stone-900">
                        <span className="font-medium">{auditLabel(a.action)}</span>
                        {a.target_label &&
                          (a.target_id && a.action !== "user.delete" ? (
                            <>
                              {" · "}
                              <Link href={`/admin/users/${a.target_id}`} className="text-ink-700 hover:underline">
                                {a.target_label}
                              </Link>
                            </>
                          ) : (
                            <span className="text-stone-500"> · {a.target_label}</span>
                          ))}
                      </p>
                      <p className="mt-0.5 text-[0.75rem] text-stone-500">by {a.actor_email}</p>
                      {lines.length > 0 && (
                        <ul className="mt-1.5 space-y-0.5">
                          {lines.map((l) => (
                            <li key={l} className="break-all font-mono text-[0.71875rem] text-stone-500">
                              {l}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <span className="shrink-0 text-[0.75rem] text-stone-500" title={formatDateTime(a.created_at)}>
                      <Time value={a.created_at} />
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="border-t border-stone-100">
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                basePath="/admin/audit"
                params={{ action: action || undefined }}
              />
            </div>
          </>
        ) : (
          <EmptyState icon={ScrollText} title={action ? "No entries of this type" : "Nothing recorded yet"}>
            {action ? "Try another filter." : "Changes made in the admin panel will appear here."}
          </EmptyState>
        )}
      </Card>
    </>
  );
}
