"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { getPlan } from "@/lib/billing/plans";
import { getEntitlement } from "@/lib/billing/entitlements";
import { gatewayProblem, getGatewayFresh } from "@/lib/billing/gateways";
import { newPaymentRef, type PaymentRow } from "@/lib/billing/fulfill";
import { getPayment } from "@/lib/billing/reconcile";
import { errorMessage, siteUrl } from "@/lib/billing/http";
import { networkById, TOKENS, type TokenSymbol } from "@/lib/billing/networks";
import { startBlockFor, uniqueAmountCandidates, verifySubmittedTx } from "@/lib/billing/crypto";
import { toUnits } from "@/lib/billing/providers/chain";
import { createStripeCheckout, setStripeCancelAtPeriodEnd } from "@/lib/billing/providers/stripe";
import { cancelPaddleSubscription, createPaddleTransaction, resumePaddleSubscription } from "@/lib/billing/providers/paddle";
import { createCryptomusInvoice } from "@/lib/billing/providers/cryptomus";
import { planPrice, type BillingInterval } from "@/lib/billing/shared";
import { UUID_RE } from "@/lib/admin/queries";

export interface FormState {
  ok: boolean;
  message: string;
  at: number;
}
const ok = (message: string): FormState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): FormState => ({ ok: false, message, at: Date.now() });

/** Max new payment attempts per user per hour (stops someone filling the crypto amount pool). */
const MAX_ATTEMPTS_PER_HOUR = 10;

async function signedIn(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/dashboard/billing");
  return user;
}

async function customerIdFor(userId: string, provider: "stripe" | "paddle"): Promise<string | null> {
  const rows = await db()<{ provider_customer_id: string | null }[]>`
    select provider_customer_id from subscriptions
    where user_id = ${userId} and provider = ${provider} and provider_customer_id is not null
    order by created_at desc limit 1
  `;
  return rows[0]?.provider_customer_id ?? null;
}

const isUniqueViolation = (err: unknown) => (err as { code?: string })?.code === "23505";

export async function startCheckout(_prev: FormState | undefined, form: FormData): Promise<FormState> {
  const user = await signedIn();
  const plan = await getPlan(String(form.get("plan") ?? ""));
  const interval: BillingInterval = form.get("interval") === "year" ? "year" : "month";
  const method = String(form.get("method") ?? "");

  if (!plan || !plan.active || plan.id === "free") return fail("That plan isn't available.");
  const amountCents = planPrice(plan, interval);
  if (!amountCents || amountCents <= 0) return fail(`${plan.name} isn't available ${interval === "year" ? "yearly" : "monthly"}.`);
  if (!method) return fail("Choose a payment method.");

  const ent = await getEntitlement(user.id);
  if (ent.subscription && !ent.subscription.cancel_at_period_end) {
    return fail("You already have a subscription that renews automatically. Cancel it on the billing page first; your plan keeps working until the period ends.");
  }

  const [{ n }] = await db()<{ n: number }[]>`
    select count(*)::int as n from payments where user_id = ${user.id} and created_at > now() - interval '1 hour' and raw->>'renewal' is null
  `;
  if (n >= MAX_ATTEMPTS_PER_HOUR) return fail("Too many payment attempts. Please wait a while and try again.");

  const id = randomUUID();
  const site = await siteUrl();
  const payPage = `${site}/dashboard/billing/pay/${id}`;
  const [provider, ...rest] = method.split(":");

  const insert = (fields: { provider: string; expiresMinutes: number; extra?: Partial<Record<string, string | number | null>> }) => {
    const e = fields.extra ?? {};
    return db()`
      insert into payments (id, ref, user_id, user_email, plan_id, interval, provider, amount_cents, expires_at,
                            crypto_network, crypto_token, crypto_amount, crypto_units, crypto_address, crypto_start_block, manual_method)
      values (${id}, ${newPaymentRef()}, ${user.id}, ${user.email}, ${plan.id}, ${interval}, ${fields.provider}, ${amountCents},
              now() + make_interval(mins => ${fields.expiresMinutes}),
              ${e.crypto_network ?? null}, ${e.crypto_token ?? null}, ${e.crypto_amount ?? null}, ${e.crypto_units ?? null},
              ${e.crypto_address ?? null}, ${e.crypto_start_block ?? null}, ${e.manual_method ?? null})
    `;
  };
  const markFailed = (err: unknown) =>
    db()`update payments set status = 'failed', updated_at = now(), raw = raw || ${db().json({ error: errorMessage(err) })} where id = ${id}`.catch(() => {});

  let destination = `/dashboard/billing/pay/${id}`;
  try {
    switch (provider) {
      case "stripe": {
        const g = await getGatewayFresh("stripe");
        if (!g.enabled || gatewayProblem(g)) return fail("Card payments aren't available right now.");
        await insert({ provider: "stripe", expiresMinutes: 24 * 60 });
        try {
          const s = await createStripeCheckout(g, {
            paymentId: id,
            userId: user.id,
            email: user.email,
            plan,
            interval,
            amountCents,
            customerId: await customerIdFor(user.id, "stripe"),
            successUrl: `${payPage}?return=1`,
            cancelUrl: `${payPage}?canceled=1`,
          });
          await db()`update payments set provider_ref = ${s.id}, checkout_url = ${s.url} where id = ${id}`;
          destination = s.url;
        } catch (err) {
          await markFailed(err);
          console.error("[billing] Stripe checkout failed", err);
          return fail("Couldn't start the card payment. Please try again or choose another method.");
        }
        break;
      }
      case "paddle": {
        const g = await getGatewayFresh("paddle");
        if (!g.enabled || gatewayProblem(g)) return fail("Paddle isn't available right now.");
        await insert({ provider: "paddle", expiresMinutes: 24 * 60 });
        try {
          const t = await createPaddleTransaction(g, {
            paymentId: id,
            userId: user.id,
            plan,
            interval,
            amountCents,
            customerId: await customerIdFor(user.id, "paddle"),
          });
          await db()`update payments set provider_ref = ${t.id} where id = ${id}`;
        } catch (err) {
          await markFailed(err);
          console.error("[billing] Paddle transaction failed", err);
          return fail("Couldn't start the Paddle checkout. Please try again or choose another method.");
        }
        break;
      }
      case "cryptomus": {
        const g = await getGatewayFresh("cryptomus");
        if (!g.enabled || gatewayProblem(g)) return fail("Cryptomus isn't available right now.");
        await insert({ provider: "cryptomus", expiresMinutes: g.config.lifetimeMinutes });
        try {
          const inv = await createCryptomusInvoice(g, {
            orderId: id,
            amountCents,
            returnUrl: payPage,
            successUrl: `${payPage}?return=1`,
            callbackUrl: `${site}/api/webhooks/cryptomus`,
          });
          await db()`update payments set provider_ref = ${inv.uuid}, checkout_url = ${inv.url} where id = ${id}`;
          destination = inv.url;
        } catch (err) {
          await markFailed(err);
          console.error("[billing] Cryptomus invoice failed", err);
          return fail("Couldn't create the crypto invoice. Please try again or choose another method.");
        }
        break;
      }
      case "crypto": {
        const [networkId, token] = rest as [string, TokenSymbol];
        const g = await getGatewayFresh("crypto");
        const net = networkById(networkId);
        const cfg = g.config.networks[networkId];
        if (!g.enabled || !net || !cfg?.enabled || !cfg.address || !TOKENS.includes(token) || !cfg.tokens.includes(token) || !net.tokens[token]) {
          return fail("That network or coin isn't available.");
        }
        const decimals = net.tokens[token]!.decimals;
        let startBlock: number | null = null;
        try {
          startBlock = await startBlockFor(g, networkId);
        } catch (err) {
          console.error("[billing] could not read block height", err);
          return fail(`Couldn't reach the ${net.name} network. Please try again or pick another network.`);
        }
        let placed = false;
        for (const amount of uniqueAmountCandidates(amountCents)) {
          try {
            await insert({
              provider: "crypto",
              expiresMinutes: g.config.windowMinutes,
              extra: {
                crypto_network: networkId,
                crypto_token: token,
                crypto_amount: amount,
                crypto_units: toUnits(amount, decimals).toString(),
                crypto_address: cfg.address,
                crypto_start_block: startBlock,
              },
            });
            placed = true;
            break;
          } catch (err) {
            if (!isUniqueViolation(err)) throw err;
          }
        }
        if (!placed) return fail("Too many open orders right now. Please try again in a few minutes.");
        break;
      }
      case "manual": {
        const g = await getGatewayFresh("manual");
        const m = g.config.methods.find((x) => x.id === rest[0] && x.enabled);
        if (!g.enabled || !m) return fail("That payment method isn't available.");
        await insert({ provider: "manual", expiresMinutes: 7 * 24 * 60, extra: { manual_method: m.name } });
        break;
      }
      default:
        return fail("Choose a payment method.");
    }
  } catch (err) {
    console.error("[billing] checkout failed", err);
    return fail("Something went wrong. Please try again.");
  }
  redirect(destination);
}

/** Loads a payment and checks it belongs to the signed-in user. */
async function ownPayment(user: CurrentUser, form: FormData): Promise<PaymentRow | null> {
  const id = String(form.get("paymentId") ?? "");
  if (!UUID_RE.test(id)) return null;
  const p = await getPayment(id);
  return p && p.user_id === user.id ? p : null;
}

export async function submitManualPayment(_prev: FormState | undefined, form: FormData): Promise<FormState> {
  const user = await signedIn();
  const p = await ownPayment(user, form);
  if (!p || p.provider !== "manual") return fail("Payment not found.");
  if (p.status !== "pending" && p.status !== "review") return fail("This payment can't be changed anymore.");
  const reference = String(form.get("reference") ?? "").trim().slice(0, 200);
  const note = String(form.get("note") ?? "").trim().slice(0, 1000);
  if (reference.length < 3) return fail("Enter the transaction ID or reference from your payment.");
  await db()`
    update payments set status = 'review', manual_reference = ${reference}, manual_note = ${note || null},
      expires_at = null, updated_at = now()
    where id = ${p.id} and status in ('pending', 'review')
  `;
  revalidatePath(`/dashboard/billing/pay/${p.id}`);
  revalidatePath("/admin", "layout");
  return ok("Thanks! We'll check your payment and activate your plan, usually within a few hours.");
}

export async function submitCryptoTx(_prev: FormState | undefined, form: FormData): Promise<FormState> {
  const user = await signedIn();
  const p = await ownPayment(user, form);
  if (!p || p.provider !== "crypto") return fail("Payment not found.");
  if (p.status === "paid") return ok("This payment is already complete.");
  if (p.status !== "pending" && p.status !== "expired") return fail("This order is closed. Please start a new one.");
  const r = await verifySubmittedTx(p, String(form.get("txHash") ?? ""));
  revalidatePath(`/dashboard/billing/pay/${p.id}`);
  if (r.ok) revalidatePath("/dashboard", "layout");
  return r.ok ? ok(r.message) : fail(r.message);
}

export async function cancelPayment(_prev: FormState | undefined, form: FormData): Promise<FormState> {
  const user = await signedIn();
  const p = await ownPayment(user, form);
  if (!p) return fail("Payment not found.");
  const rows = await db()`
    update payments set status = 'canceled', updated_at = now() where id = ${p.id} and status in ('pending', 'review') returning id
  `;
  revalidatePath("/dashboard/billing", "layout");
  return rows.length ? ok("Payment canceled.") : fail("This payment can't be canceled anymore.");
}

export async function setSubscriptionRenewal(_prev: FormState | undefined, form: FormData): Promise<FormState> {
  const user = await signedIn();
  const renew = form.get("renew") === "true";
  const ent = await getEntitlement(user.id);
  const sub = ent.subscription;
  if (!sub) return fail("You don't have an auto-renewing subscription.");
  try {
    if (sub.provider === "stripe") {
      await setStripeCancelAtPeriodEnd(await getGatewayFresh("stripe"), sub.provider_subscription_id, !renew);
    } else {
      const g = await getGatewayFresh("paddle");
      if (renew) await resumePaddleSubscription(g, sub.provider_subscription_id);
      else await cancelPaddleSubscription(g, sub.provider_subscription_id);
    }
  } catch (err) {
    console.error("[billing] subscription change failed", err);
    return fail("Couldn't update your subscription right now. Please try again.");
  }
  await db()`update subscriptions set cancel_at_period_end = ${!renew}, updated_at = now() where id = ${sub.id}`;
  revalidatePath("/dashboard", "layout");
  return ok(renew ? "Auto-renew is back on." : "Auto-renew is off. Your plan stays active until the end of the period.");
}
