import { getGatewayFresh } from "@/lib/billing/gateways";
import { claimEvent, fulfillPayment, recordRefund, recordRenewal, releaseEvent, syncSubscription } from "@/lib/billing/fulfill";
import { db } from "@/lib/db";
import { getPayment } from "@/lib/billing/reconcile";
import {
  getStripeCharge,
  getStripeSession,
  getStripeSubscription,
  stripeChargeRefs,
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
    // Refunds and chargebacks: the affiliate's share of the refunded part is taken back.
    case "charge.refunded": {
      await refundCharge(g, obj, `stripe:charge:${String(obj.id)}`, Number(obj.amount_refunded ?? 0));
      return;
    }
    case "charge.dispute.created": {
      if (typeof obj.charge !== "string") return;
      const charge = await getStripeCharge(g, obj.charge);
      await refundCharge(g, charge, `stripe:dispute:${String(obj.id)}`, Number(obj.amount ?? 0));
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

/** Finds our payment for a Stripe charge and records `refunded` (in the charge's currency units) against it. */
async function refundCharge(g: Awaited<ReturnType<typeof getGatewayFresh<"stripe">>>, charge: Json, refundId: string, refunded: number) {
  const chargeAmount = Number(charge.amount ?? 0);
  if (!(refunded > 0) || !(chargeAmount > 0)) return;
  const { invoiceId, sessionIds } = await stripeChargeRefs(g, charge);
  const refs = [invoiceId, ...sessionIds].filter((r): r is string => !!r);
  if (!refs.length) {
    console.warn(`[stripe webhook] refund ${refundId}: no invoice found for charge ${String(charge.id)}`);
    return;
  }
  const [p] = await db()<{ id: string; amount_cents: number }[]>`
    select id, amount_cents from payments
    where provider = 'stripe' and (provider_ref in ${db()(refs)} or raw->'stripe'->>'invoice' in ${db()(refs)})
    order by created_at limit 1
  `;
  if (!p) {
    console.warn(`[stripe webhook] refund ${refundId}: no payment matches ${refs.join(", ")}`);
    return;
  }
  // Scale to our USD amount, in case the charge was in another currency.
  const cents = refunded >= chargeAmount ? p.amount_cents : Math.round((p.amount_cents * refunded) / chargeAmount);
  await recordRefund(p.id, refundId, cents);
}
