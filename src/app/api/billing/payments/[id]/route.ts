import { getCurrentUser } from "@/lib/auth/session";
import { getPayment, refreshPayment } from "@/lib/billing/reconcile";
import { UUID_RE } from "@/lib/admin/queries";

// Polled by the payment page: checks the provider/blockchain and returns the current status.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await params;
  if (!UUID_RE.test(id)) return Response.json({ error: "Not found" }, { status: 404 });

  const p = await getPayment(id);
  if (!p || (p.user_id !== user.id && !user.isAdmin)) return Response.json({ error: "Not found" }, { status: 404 });

  await refreshPayment(p);
  const fresh = (await getPayment(id)) ?? p;
  return Response.json(
    { status: fresh.status, paidAt: fresh.paid_at ?? null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
