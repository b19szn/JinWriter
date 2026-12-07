import { getGatewayFresh } from "@/lib/billing/gateways";
import { claimEvent, fulfillPayment, recordRenewal, releaseEvent, syncSubscription } from "@/lib/billing/fulfill";
import { getPayment } from "@/lib/billing/reconcile";
import {
  getStripeSession,
  getStripeSubscription,
  invoiceSubscriptionId,
  stripePeriodEnd,
  stripeSubscriptionInfo,
  verifyStripeSignature,
} from "@/lib/billing/providers/stripe";

type Json = Record<string, unknown>;

export async function POST(request: Request) {
  const raw = await request.text();
  const g = await getGatewayFresh("stripe");
  if (!verifyStripeSignature(raw, request.headers.get("stripe-signature"), g.secrets.webhookSecret ?? "")) {
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(raw) as { id: string; type: string; data: { object: Json } };
  if (!(await claimEvent("stripe", event.id))) return Response.json({ received: true, duplicate: true });

  try {
    await handle(g, event.type, event.data.object);
    return Response.json({ received: true });
  } catch (err) {
    console.error(`[stripe webhook] ${event.type} ${event.id} failed`, err);
    await releaseEvent("stripe", event.id); // let Stripe's retry try again
    return Response.json({ error: "Handler failed" }, { status: 500 });
  }
}

async function handle(g: Awaited<ReturnType<typeof getGatewayFresh<"stripe">>>, type: string, obj: Json) {
  switch (type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      // Re-read the session from Stripe (with the subscription expanded) rather than trusting the payload.
      const s = await getStripeSession(g, String(obj.id));
      if (!s.paymentId || !s.paid || !s.subscription) return;
      const p = await getPayment(s.paymentId);
      if (!p || p.provider !== "stripe") return;
      await fulfillPayment(p.id, { subscription: s.subscription, providerRef: String(obj.id), raw: { stripe: s.raw } });
      return;
    }
    case "invoice.paid": {
      // The first invoice is covered by checkout.session.completed.
      if (obj.billing_reason === "subscription_create") return;
      const subId = invoiceSubscriptionId(obj);
      if (!subId) return;
      const sub = await getStripeSubscription(g, subId);
      const periodEnd = stripePeriodEnd(sub);
      if (!periodEnd) return;
      await recordRenewal({
        provider: "stripe",
        subscriptionId: subId,
        providerRef: String(obj.id),
        amountCents: Number(obj.amount_paid ?? 0),
        periodEnd,
        raw: { stripe: { invoice: obj.id, billing_reason: obj.billing_reason } },
      });
      return;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const info = stripeSubscriptionInfo(obj);
      if (!info) return;
      await syncSubscription({
        provider: "stripe",
        subscriptionId: info.subscriptionId,
        status: type === "customer.subscription.deleted" ? "canceled" : info.status,
        cancelAtPeriodEnd: info.cancelAtPeriodEnd,
        periodEnd: info.periodEnd,
      });
      return;
    }
  }
}
