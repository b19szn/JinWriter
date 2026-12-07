import "server-only";
import { db } from "@/lib/db";
import { getGatewayFresh } from "./gateways";
import { fulfillPayment, type PaymentRow } from "./fulfill";
import { checkCryptoNetwork } from "./crypto";
import { getStripeSession } from "./providers/stripe";
import { getPaddleSubscription, getPaddleTransaction, paddleSubscriptionInfo, paddleTxnPaid } from "./providers/paddle";
import { cryptomusFailed, cryptomusPaid, getCryptomusInvoice } from "./providers/cryptomus";
import { errorMessage } from "./http";

/** Seconds between provider look-ups for the same payment (polling pages call this often). */
const MIN_GAP_SECONDS = 6;

export async function getPayment(id: string): Promise<PaymentRow | null> {
  const rows = await db()<PaymentRow[]>`select * from payments where id = ${id}`;
  return rows[0] ?? null;
}

async function setStatus(id: string, status: "failed" | "expired", note?: string) {
  await db()`
    update payments set status = ${status}, updated_at = now(),
      raw = raw || ${db().json({ last_check: note ?? status })}
    where id = ${id} and status = 'pending'
  `;
}

/**
 * Asks the payment's provider whether it has been paid, and completes it if so.
 * Webhooks normally do this first; this is the safety net (and makes local testing work).
 */
export async function refreshPayment(p: PaymentRow, opts: { force?: boolean } = {}): Promise<{ error?: string }> {
  if (p.status !== "pending" && !(p.provider === "crypto" && p.status === "expired")) return {};

  if (p.provider === "crypto") {
    if (!p.crypto_network) return {};
    const r = await checkCryptoNetwork(p.crypto_network, opts);
    if (p.status === "pending" && p.expires_at && p.expires_at < new Date()) await setStatus(p.id, "expired");
    return r.error ? { error: r.error } : {};
  }

  if (p.provider === "manual") {
    if (p.expires_at && p.expires_at < new Date()) await setStatus(p.id, "expired");
    return {};
  }

  if (!p.provider_ref) return {};
  if (!opts.force) {
    const claimed = await db()`
      update payments set updated_at = now()
      where id = ${p.id} and updated_at < now() - make_interval(secs => ${MIN_GAP_SECONDS}) returning id
    `;
    if (!claimed.length) return {};
  }

  try {
    if (p.provider === "stripe") {
      const g = await getGatewayFresh("stripe");
      const s = await getStripeSession(g, p.provider_ref);
      if (s.paid && s.subscription) {
        await fulfillPayment(p.id, { subscription: s.subscription, raw: { stripe: s.raw } });
      } else if (s.expired) {
        await setStatus(p.id, "expired", "Checkout session expired");
      }
    } else if (p.provider === "paddle") {
      const g = await getGatewayFresh("paddle");
      const t = await getPaddleTransaction(g, p.provider_ref);
      if (paddleTxnPaid(t) && typeof t.subscription_id === "string") {
        const sub = paddleSubscriptionInfo(await getPaddleSubscription(g, t.subscription_id));
        if (sub) await fulfillPayment(p.id, { subscription: sub, raw: { paddle: { transaction_id: t.id } } });
      } else if (t.status === "canceled") {
        await setStatus(p.id, "failed", "Paddle transaction canceled");
      }
    } else if (p.provider === "cryptomus") {
      const g = await getGatewayFresh("cryptomus");
      const inv = await getCryptomusInvoice(g, { uuid: p.provider_ref });
      const status = inv.payment_status ?? inv.status;
      if (cryptomusPaid(status)) {
        await fulfillPayment(p.id, { txHash: inv.txid ?? null, raw: { cryptomus: { uuid: inv.uuid, status } } });
      } else if (cryptomusFailed(status) || (inv.is_final && !cryptomusPaid(status))) {
        await setStatus(p.id, status === "cancel" ? "expired" : "failed", `Cryptomus: ${status}`);
      }
    }
    return {};
  } catch (err) {
    console.error(`[billing] refresh ${p.provider} payment ${p.id} failed`, err);
    return { error: errorMessage(err) };
  }
}
