import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { fetchJson } from "../http";
import type { Gateway } from "../gateways";

// Cryptomus merchant API. Every request is signed: md5(base64(json body) + payment API key).
const API =
  (process.env.NODE_ENV !== "production" && process.env.BILLING_TEST_CRYPTOMUS_API) || "https://api.cryptomus.com";

type Json = Record<string, unknown>;

const sign = (json: string, apiKey: string) =>
  createHash("md5").update(Buffer.from(json, "utf8").toString("base64") + apiKey).digest("hex");

async function call<T = Json>(g: Gateway<"cryptomus">, path: string, body: Json): Promise<T> {
  const apiKey = g.secrets.apiKey;
  if (!apiKey || !g.config.merchantId) throw new Error("Cryptomus merchant ID or API key is not set");
  const json = JSON.stringify(body);
  const res = await fetchJson<{ state: number; result?: T; message?: string }>(`${API}${path}`, {
    method: "POST",
    headers: { merchant: g.config.merchantId, sign: sign(json, apiKey), "Content-Type": "application/json" },
    body: json,
  });
  if (res.state !== 0) throw new Error(res.message ?? "Cryptomus request failed");
  return res.result as T;
}

export interface CryptomusInvoice {
  uuid: string;
  order_id: string;
  amount: string;
  currency: string;
  url: string;
  status?: string;
  payment_status?: string;
  is_final?: boolean;
  txid?: string | null;
}

export async function createCryptomusInvoice(
  g: Gateway<"cryptomus">,
  o: { orderId: string; amountCents: number; returnUrl: string; successUrl: string; callbackUrl: string }
): Promise<CryptomusInvoice> {
  return call<CryptomusInvoice>(g, "/v1/payment", {
    amount: (o.amountCents / 100).toFixed(2),
    currency: "USD",
    order_id: o.orderId,
    url_return: o.returnUrl,
    url_success: o.successUrl,
    url_callback: o.callbackUrl,
    lifetime: g.config.lifetimeMinutes * 60,
    is_payment_multiple: true,
  });
}

export async function getCryptomusInvoice(g: Gateway<"cryptomus">, uuidOrOrderId: { uuid?: string; order_id?: string }) {
  return call<CryptomusInvoice>(g, "/v1/payment/info", uuidOrOrderId);
}

export const cryptomusPaid = (status: unknown) => status === "paid" || status === "paid_over";
export const cryptomusFailed = (status: unknown) =>
  status === "cancel" || status === "fail" || status === "system_fail" || status === "wrong_amount";

/** Checks the merchant ID and key work by asking for a non-existent invoice (a signature error means bad keys). */
export async function testCryptomus(g: Gateway<"cryptomus">): Promise<string> {
  try {
    await call(g, "/v1/payment/info", { order_id: "jinwriter-connection-test" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/sign|merchant|unauth|forbidden|401|403/i.test(msg)) throw err;
    // "not found" means the request was authenticated, which is what we're testing.
  }
  return "Cryptomus account";
}

/**
 * PHP-compatible JSON for webhook signatures: Cryptomus signs json_encode() output,
 * which escapes "/" as "\/" (unicode is left as-is with JSON_UNESCAPED_UNICODE).
 */
const phpJson = (v: unknown) => JSON.stringify(v).replace(/\//g, "\\/");

/** Verifies the `sign` field of a webhook body. */
export function verifyCryptomusWebhook(body: Json, apiKey: string): boolean {
  const given = typeof body.sign === "string" ? body.sign : "";
  if (!given || !apiKey) return false;
  const { sign: _omit, ...rest } = body;
  void _omit;
  const expected = Buffer.from(sign(phpJson(rest), apiKey));
  const got = Buffer.from(given);
  return got.length === expected.length && timingSafeEqual(got, expected);
}
