import { MonitorSmartphone, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { countExpiredSessions, listSessions } from "@/lib/admin/queries";
import { formatNumber } from "@/lib/admin/format";
import { purgeExpiredSessions } from "@/app/actions/admin";
import { ActionButton } from "@/components/admin/actions-ui";
import SessionList from "@/components/admin/SessionList";
import { Card, EmptyState, PageHeader, Pagination, pageParam } from "@/components/admin/ui";

export const metadata = { title: "Sessions" };

const PAGE_SIZE = 50;

export default async function AdminSessionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await requireAdmin();
  const page = pageParam((await searchParams).page);
  const [{ rows, total }, expired] = await Promise.all([
    listSessions({ page, pageSize: PAGE_SIZE }),
    countExpiredSessions(),
  ]);

  return (
    <>
      <PageHeader
        title="Sessions"
        description={`${formatNumber(total)} signed-in device${total === 1 ? "" : "s"}, most recently active first. Sign out any device you don't recognise.`}
        actions={
          expired > 0 && (
            <ActionButton action={purgeExpiredSessions} size="sm">
              <Trash2 size={14} /> Clear {formatNumber(expired)} expired
            </ActionButton>
          )
        }
      />

      <Card padded={false}>
        {rows.length ? (
          <>
            <SessionList sessions={rows} showUser currentUserId={admin.id} />
            <div className="border-t border-stone-100">
              <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/admin/sessions" params={{}} />
            </div>
          </>
        ) : (
          <EmptyState icon={MonitorSmartphone} title="No one is signed in" />
        )}
      </Card>
    </>
  );
}
