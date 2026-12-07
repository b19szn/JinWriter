import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { getGatewayFresh, type Gateway } from "./gateways";
import { networkById, type TokenSymbol } from "./networks";
import { fulfillPayment, type PaymentRow } from "./fulfill";
import {
  evmHead,
  evmScan,
  fromUnits,
  normalizeTxHash,
  solanaScan,
  toUnits,
  tronScan,
  verifyTransfer,
  type ChainCtx,
  type Transfer,
} from "./providers/chain";
import { errorMessage } from "./http";

/** Minimum seconds between automatic blockchain checks of one network (shared by all visitors). */
const CHECK_EVERY_SECONDS = 8;
/** Late payments to recently expired orders are still matched for this long. */
const LATE_HOURS = 24;
/** Max blocks scanned per check, as a multiple of the network's chunk size. */
const MAX_CHUNKS = 8;

export function chainCtx(g: Gateway<"crypto">, networkId: string): ChainCtx | null {
  const net = networkById(networkId);
  const cfg = g.config.networks[networkId];
  if (!net || !cfg) return null;
  return { net, cfg, tronApiKey: g.secrets.tronApiKey };
}

/**
 * Picks a unique amount for a new order: the plan price plus a tiny random offset
 * (0.0001–0.0999), so each open order on a network/token can be told apart on-chain.
 */
export function uniqueAmountCandidates(amountCents: number, count = 6): string[] {
  const base = BigInt(amountCents) * BigInt(100); // in 1/10000 dollars
  const seen = new Set<string>();
  while (seen.size < count) {
    const v = base + BigInt(randomInt(1, 1000));
    const s = v.toString().padStart(5, "0");
    seen.add(`${s.slice(0, -4)}.${s.slice(-4)}`);
  }
  return [...seen];
}

/** Current block (EVM only) so scans can start where the order began. */
export async function startBlockFor(g: Gateway<"crypto">, networkId: string): Promise<number | null> {
  const c = chainCtx(g, networkId);
  if (!c || c.net.kind !== "evm") return null;
  return Math.max(0, (await evmHead(c)) - 5);
}

interface Candidate extends PaymentRow {
  late: boolean;
}

async function candidates(networkId: string): Promise<Candidate[]> {
  return db()<Candidate[]>`
    select *, status <> 'pending' as late from payments
    where provider = 'crypto' and crypto_network = ${networkId}
      and (status = 'pending' or (status = 'expired' and created_at > now() - make_interval(hours => ${LATE_HOURS})))
    order by (status = 'pending') desc, created_at
  `;
}

function matchTransfer(list: Candidate[], t: Transfer, kind: string): Candidate | undefined {
  return list.find((p) => {
    if (p.crypto_token !== t.token || !p.crypto_units || BigInt(p.crypto_units) !== t.units) return false;
    const addr = kind === "evm" ? p.crypto_address?.toLowerCase() : p.crypto_address;
    if (addr !== t.to) return false;
    if (t.block !== undefined && p.crypto_start_block && t.block < Number(p.crypto_start_block)) return false;
    if (t.time !== undefined && t.time < Math.floor(new Date(p.created_at).getTime() / 1000) - 600) return false;
    return true;
  });
}

/**
 * Looks for incoming payments on one network and completes matching orders.
 * Throttled per network, so many visitors polling at once cause one check.
 */
export async function checkCryptoNetwork(networkId: string, opts: { force?: boolean } = {}): Promise<{ matched: number; error?: string }> {
  const g = await getGatewayFresh("crypto");
  const c = chainCtx(g, networkId);
  if (!c || !c.cfg.enabled || !c.cfg.address) return { matched: 0 };

  // Claim this check (throttle). The row is created on first use.
  await db()`insert into crypto_scan_state (network, checked_at) values (${networkId}, now() - interval '1 hour') on conflict do nothing`;
  const claimed = await db()<{ last_block: string | null }[]>`
    update crypto_scan_state set checked_at = now()
    where network = ${networkId} and (${opts.force ?? false} or checked_at < now() - make_interval(secs => ${CHECK_EVERY_SECONDS}))
    returning last_block
  `;
  if (!claimed.length) return { matched: 0 };

  const list = await candidates(networkId);
  if (!list.length) {
    await db()`update crypto_scan_state set last_block = null where network = ${networkId}`;
    return { matched: 0 };
  }

  try {
    let transfers: Transfer[] = [];
    if (c.net.kind === "evm") {
      const head = await evmHead(c);
      const to = head - (c.cfg.confirmations - 1);
      const minStart = Math.min(...list.map((p) => Number(p.crypto_start_block ?? to)));
      const last = claimed[0].last_block === null ? null : Number(claimed[0].last_block);
      const span = (c.net.logChunk ?? 2000) * MAX_CHUNKS;
      let from = last === null ? minStart : Math.max(last + 1, minStart);
      from = Math.max(from, to - span * 4); // never crawl absurdly far back
      const until = Math.min(to, from + span - 1);
      const addresses = [...new Set(list.map((p) => p.crypto_address!.toLowerCase()))];
      transfers = await evmScan(c, addresses, from, until);
      if (until >= from) await db()`update crypto_scan_state set last_block = ${until} where network = ${networkId}`;
    } else {
      const since = Math.min(...list.map((p) => new Date(p.created_at).getTime())) - 10 * 60 * 1000;
      const addresses = [...new Set(list.map((p) => p.crypto_address!))];
      if (c.net.kind === "tron") {
        for (const a of addresses) transfers.push(...(await tronScan(c, a, since)));
      } else {
        const used = await db()<{ tx_hash: string }[]>`
          select tx_hash from payments where provider = 'crypto' and crypto_network = ${networkId} and tx_hash is not null
            and created_at > now() - interval '3 days'
        `;
        const skip = new Set(used.map((u) => u.tx_hash));
        for (const a of addresses) transfers.push(...(await solanaScan(c, a, Math.floor(since / 1000), skip)));
      }
    }

    let matched = 0;
    for (const t of transfers) {
      const p = matchTransfer(list, t, c.net.kind);
      if (!p) continue;
      try {
        const r = await fulfillPayment(p.id, {
          txHash: t.txHash,
          raw: { chain: { network: networkId, token: t.token, units: t.units.toString(), block: t.block ?? null, matched: "scan" } },
        });
        if (r.ok && !r.already) matched++;
        list.splice(list.indexOf(p), 1);
      } catch (err) {
        // Most likely the tx was already used for another order (unique index).
        console.error("[crypto] could not fulfill", p.id, errorMessage(err));
      }
    }
    return { matched };
  } catch (err) {
    console.error(`[crypto] ${networkId} check failed`, err);
    return { matched: 0, error: errorMessage(err) };
  }
}

export type SubmitTxResult = { ok: true; message: string } | { ok: false; pending?: boolean; message: string };

/** The buyer (or an admin) gives a transaction hash; verify it on-chain and complete the order. */
export async function verifySubmittedTx(payment: PaymentRow, rawHash: string, opts: { admin?: boolean } = {}): Promise<SubmitTxResult> {
  if (payment.provider !== "crypto" || !payment.crypto_network || !payment.crypto_token || !payment.crypto_address)
    return { ok: false, message: "This isn't a crypto payment." };
  if (payment.status === "paid") return { ok: true, message: "This payment is already complete." };
  const g = await getGatewayFresh("crypto");
  const c = chainCtx(g, payment.crypto_network);
  if (!c) return { ok: false, message: "This network is no longer available." };
  const hash = normalizeTxHash(c.net.kind, rawHash);
  if (!hash) return { ok: false, message: `That doesn't look like a ${c.net.name} transaction hash.` };

  const reused = await db()`
    select 1 from payments where provider = 'crypto' and crypto_network = ${payment.crypto_network}
      and lower(tx_hash) = ${hash.toLowerCase()} and id <> ${payment.id}
  `;
  if (reused.length) return { ok: false, message: "This transaction was already used for another order." };

  let check;
  try {
    check = await verifyTransfer(c, hash, payment.crypto_address, payment.crypto_token as TokenSymbol);
  } catch (err) {
    console.error("[crypto] verify failed", err);
    return { ok: false, pending: true, message: "Couldn't reach the blockchain right now. Please try again in a minute." };
  }
  if (!check.ok) return { ok: false, pending: check.pending, message: check.reason };

  const decimals = c.net.tokens[payment.crypto_token as TokenSymbol]?.decimals ?? 6;
  const expected = BigInt(payment.crypto_units ?? "0");
  if (check.units < expected) {
    return {
      ok: false,
      message: `This transaction sent ${fromUnits(check.units, decimals)} ${payment.crypto_token}, but the order needs ${payment.crypto_amount}. Contact support with your reference ${payment.ref}.`,
    };
  }
  if (!opts.admin) {
    if (check.block !== undefined && payment.crypto_start_block && check.block < Number(payment.crypto_start_block))
      return { ok: false, message: "This transaction was sent before the order was created." };
    if (check.time !== undefined && check.time < Math.floor(new Date(payment.created_at).getTime() / 1000) - 600)
      return { ok: false, message: "This transaction was sent before the order was created." };
  }
  try {
    await fulfillPayment(payment.id, {
      txHash: hash,
      raw: { chain: { network: payment.crypto_network, token: check.token, units: check.units.toString(), block: check.block ?? null, matched: opts.admin ? "admin" : "hash" } },
    });
  } catch (err) {
    console.error("[crypto] fulfill by hash failed", err);
    return { ok: false, message: "This transaction was already used for another order." };
  }
  return { ok: true, message: "Payment confirmed. Your plan is active." };
}

export { toUnits };
