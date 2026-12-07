import { getGatewayFresh } from "@/lib/billing/gateways";
import { claimEvent, fulfillPayment, recordRenewal, releaseEvent, syncSubscription } from "@/lib/billing/fulfill";
import { getPayment } from "@/lib/billing/reconcile";
import {
  getPaddleSubscription,
  paddleSubscriptionInfo,
  paddleTxnAmount,
  paddleTxnPaid,
  verifyPaddleSignature,
} from "@/lib/billing/providers/paddle";

type Json = Record<string, unknown>;

export async function POST(request: Request) {
  const raw = await request.text();
  const g = await getGatewayFresh("paddle");
  if (!verifyPaddleSignature(raw, request.headers.get("paddle-signature"), g.secrets.webhookSecret ?? "")) {
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(raw) as { event_id: string; event_type: string; data: Json };
  if (!(await claimEvent("paddle", event.event_id))) return Response.json({ received: true, duplicate: true });

  try {
    await handle(g, event.event_type, event.data);
    return Response.json({ received: true });
  } catch (err) {
    console.error(`[paddle webhook] ${event.event_type} ${event.event_id} failed`, err);
    await releaseEvent("paddle", event.event_id);
    return Response.json({ error: "Handler failed" }, { status: 500 });
  }
}

async function handle(g: Awaited<ReturnType<typeof getGatewayFresh<"paddle">>>, type: string, data: Json) {
  switch (type) {
    case "transaction.completed":
    case "transaction.paid": {
      if (!paddleTxnPaid(data) || typeof data.subscription_id !== "string") return;
      const sub = paddleSubscriptionInfo(await getPaddleSubscription(g, data.subscription_id));
      if (!sub) return;
      // Renewals copy the subscription's custom_data, so the first purchase is recognised by its transaction id.
      const paymentId = (data.custom_data as Json | null)?.payment_id;
      const p = typeof paymentId === "string" ? await getPayment(paymentId).catch(() => null) : null;
      if (p && p.provider === "paddle" && p.provider_ref === data.id) {
        await fulfillPayment(p.id, { subscription: sub, raw: { paddle: { transaction_id: data.id } } });
      } else {
        await recordRenewal({
          provider: "paddle",
          subscriptionId: sub.subscriptionId,
          providerRef: String(data.id),
          amountCents: paddleTxnAmount(data),
          periodEnd: sub.periodEnd,
          raw: { paddle: { transaction_id: data.id, origin: data.origin } },
        });
      }
      return;
    }
    case "subscription.updated":
    case "subscription.canceled":
    case "subscription.past_due": {
      const info = paddleSubscriptionInfo(data);
      if (!info && typeof data.id !== "string") return;
      await syncSubscription({
        provider: "paddle",
        subscriptionId: info?.subscriptionId ?? String(data.id),
        status: type === "subscription.canceled" ? "canceled" : (info?.status ?? String(data.status)),
        cancelAtPeriodEnd: info?.cancelAtPeriodEnd ?? false,
        periodEnd: info?.periodEnd ?? null,
      });
      return;
    }
  }
}
