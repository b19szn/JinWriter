import { getGatewayFresh } from "@/lib/billing/gateways";
import { getPayment, refreshPayment } from "@/lib/billing/reconcile";
import { verifyCryptomusWebhook } from "@/lib/billing/providers/cryptomus";
import { UUID_RE } from "@/lib/admin/queries";

// Cryptomus calls this when an invoice changes. We never trust the payload's status:
// the order is re-checked with Cryptomus's API, which is what actually completes it.
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }
  const g = await getGatewayFresh("cryptomus");
  const signed = verifyCryptomusWebhook(body, g.secrets.apiKey ?? "");

  const orderId = typeof body.order_id === "string" ? body.order_id : "";
  if (!UUID_RE.test(orderId)) return Response.json({ received: true });
  const p = await getPayment(orderId);
  if (!p || p.provider !== "cryptomus") return Response.json({ received: true });

  // A valid signature skips the polling throttle; an unsigned call just triggers a normal check.
  const r = await refreshPayment(p, { force: signed });
  if (r.error) return Response.json({ error: "Check failed" }, { status: 500 });
  return Response.json({ received: true });
}
