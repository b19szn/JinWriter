import "server-only";
import { createHash } from "node:crypto";
import { fetchJson, HttpError } from "../http";
import type { NetworkInfo, TokenSymbol } from "../networks";
import type { CryptoNetworkConfig } from "../gateways-shared";

// Read-only blockchain access for the direct USDT/USDC gateway. No private keys are ever
// used: we only look at transfers arriving at the admin's wallet addresses.

export interface Transfer {
  txHash: string;
  token: TokenSymbol;
  to: string; // as configured (EVM lowercased)
  units: bigint;
  block?: number;
  time?: number; // unix seconds
}

export interface ChainCtx {
  net: NetworkInfo;
  cfg: CryptoNetworkConfig;
  tronApiKey?: string;
}

const rpcUrl = (c: ChainCtx) => c.cfg.rpcUrl || c.net.defaultRpc;

async function rpc<T>(url: string, method: string, params: unknown[]): Promise<T> {
  // Public RPCs rate-limit (HTTP 429); back off briefly and retry a couple of times.
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetchJson<{ result?: T; error?: { code?: number; message?: string } }>(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        timeoutMs: 20000,
      });
      if (res.error) {
        if (res.error.code === 429 && attempt < 2) throw new HttpError("rate limited", 429, res.error);
        throw new Error(`${method}: ${res.error.message ?? "RPC error"}`);
      }
      return res.result as T;
    } catch (err) {
      if (!(err instanceof HttpError && err.status === 429 && attempt < 2)) throw err;
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
}

const tokenOf = (c: ChainCtx, contract: string): TokenSymbol | null => {
  for (const t of c.cfg.tokens) {
    const info = c.net.tokens[t];
    if (info && info.contract.toLowerCase() === contract.toLowerCase()) return t;
  }
  return null;
};

/** "20.0037" → base units for a token with `decimals` places. Throws on bad input. */
export function toUnits(amount: string, decimals: number): bigint {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(amount.trim());
  if (!m) throw new Error("Bad amount");
  const frac = (m[2] ?? "").padEnd(decimals, "0");
  if (frac.length > decimals) throw new Error("Too many decimals");
  return BigInt(m[1]) * BigInt(10) ** BigInt(decimals) + BigInt(frac || "0");
}

export function fromUnits(units: bigint, decimals: number): string {
  const s = units.toString().padStart(decimals + 1, "0");
  const whole = s.slice(0, s.length - decimals);
  const frac = s.slice(s.length - decimals).replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
}

// ── EVM ─────────────────────────────────────────────────────────────────────

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const padTopic = (addr: string) => "0x" + addr.toLowerCase().replace(/^0x/, "").padStart(64, "0");
const topicAddr = (topic: string) => "0x" + topic.slice(-40).toLowerCase();

interface EvmLog {
  address: string;
  topics: string[];
  data: string;
  blockNumber: string;
  transactionHash: string;
}

export async function evmHead(c: ChainCtx): Promise<number> {
  return Number(BigInt(await rpc<string>(rpcUrl(c), "eth_blockNumber", [])));
}

function evmTransfer(c: ChainCtx, log: EvmLog): Transfer | null {
  if (log.topics?.[0] !== TRANSFER_TOPIC || log.topics.length < 3) return null;
  const token = tokenOf(c, log.address);
  if (!token || !log.data || log.data === "0x") return null;
  return {
    txHash: log.transactionHash.toLowerCase(),
    token,
    to: topicAddr(log.topics[2]),
    units: BigInt(log.data.slice(0, 66)),
    block: Number(BigInt(log.blockNumber)),
  };
}

/** Incoming token transfers to `addresses` in [from, to], fetched in chunks. */
export async function evmScan(c: ChainCtx, addresses: string[], from: number, to: number): Promise<Transfer[]> {
  const contracts = c.cfg.tokens.map((t) => c.net.tokens[t]?.contract).filter((x): x is string => Boolean(x));
  if (!contracts.length || !addresses.length || from > to) return [];
  const chunk = c.net.logChunk ?? 2000;
  const out: Transfer[] = [];
  for (let start = from; start <= to; start += chunk) {
    const end = Math.min(to, start + chunk - 1);
    const logs = await rpc<EvmLog[]>(rpcUrl(c), "eth_getLogs", [
      {
        fromBlock: "0x" + start.toString(16),
        toBlock: "0x" + end.toString(16),
        address: contracts,
        topics: [TRANSFER_TOPIC, null, addresses.map(padTopic)],
      },
    ]);
    for (const l of logs ?? []) {
      const t = evmTransfer(c, l);
      if (t) out.push(t);
    }
  }
  return out;
}

export type TxCheck =
  | { ok: true; units: bigint; token: TokenSymbol; block?: number; time?: number }
  | { ok: false; pending?: boolean; reason: string };

async function evmVerify(c: ChainCtx, hash: string, address: string, token: TokenSymbol): Promise<TxCheck> {
  const receipt = await rpc<{ status: string; blockNumber: string; logs: EvmLog[] } | null>(
    rpcUrl(c),
    "eth_getTransactionReceipt",
    [hash]
  );
  if (!receipt) return { ok: false, pending: true, reason: "Transaction not found yet. It may still be pending." };
  if (receipt.status !== "0x1") return { ok: false, reason: "This transaction failed on the blockchain." };
  const block = Number(BigInt(receipt.blockNumber));
  const head = await evmHead(c);
  const confs = head - block + 1;
  if (confs < c.cfg.confirmations)
    return { ok: false, pending: true, reason: `Waiting for confirmations (${Math.max(0, confs)}/${c.cfg.confirmations}).` };
  let units = BigInt(0);
  for (const l of receipt.logs) {
    const t = evmTransfer(c, l);
    if (t && t.token === token && t.to === address.toLowerCase()) units += t.units;
  }
  if (!units) return { ok: false, reason: `This transaction didn't send ${token} to the payment address.` };
  return { ok: true, units, token, block };
}

// ── Tron ────────────────────────────────────────────────────────────────────

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function base58Decode(s: string): Buffer {
  let n = BigInt(0);
  for (const ch of s) {
    const i = B58.indexOf(ch);
    if (i < 0) throw new Error("Bad base58");
    n = n * BigInt(58) + BigInt(i);
  }
  let hex = n.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  const lead = s.match(/^1*/)![0].length;
  return Buffer.concat([Buffer.alloc(lead), Buffer.from(n === BigInt(0) ? "" : hex, "hex")]);
}

/** Tron base58 address → 20-byte hex (no 41 prefix), with checksum check. Null if invalid. */
export function tronToHex(addr: string): string | null {
  try {
    const raw = base58Decode(addr);
    if (raw.length !== 25 || raw[0] !== 0x41) return null;
    const body = raw.subarray(0, 21);
    const check = createHash("sha256").update(createHash("sha256").update(body).digest()).digest().subarray(0, 4);
    if (!check.equals(raw.subarray(21))) return null;
    return body.subarray(1).toString("hex");
  } catch {
    return null;
  }
}

const tronHeaders = (c: ChainCtx): Record<string, string> => ({
  "Content-Type": "application/json",
  ...(c.tronApiKey ? { "TRON-PRO-API-KEY": c.tronApiKey } : {}),
});

/** Confirmed TRC20 transfers into `address` since `sinceMs`. */
export async function tronScan(c: ChainCtx, address: string, sinceMs: number): Promise<Transfer[]> {
  const out: Transfer[] = [];
  for (const t of c.cfg.tokens) {
    const info = c.net.tokens[t];
    if (!info) continue;
    const url =
      `${rpcUrl(c)}/v1/accounts/${encodeURIComponent(address)}/transactions/trc20` +
      `?only_to=true&only_confirmed=true&limit=200&contract_address=${info.contract}&min_timestamp=${Math.floor(sinceMs)}`;
    const res = await fetchJson<{
      data?: { transaction_id: string; to: string; value: string; block_timestamp: number; token_info?: { address?: string } }[];
    }>(url, { headers: tronHeaders(c), timeoutMs: 20000 });
    for (const d of res.data ?? []) {
      if (d.to !== address || (d.token_info?.address && d.token_info.address !== info.contract)) continue;
      out.push({ txHash: d.transaction_id.toLowerCase(), token: t, to: address, units: BigInt(d.value), time: Math.floor(d.block_timestamp / 1000) });
    }
  }
  return out;
}

async function tronVerify(c: ChainCtx, hash: string, address: string, token: TokenSymbol): Promise<TxCheck> {
  const info = await fetchJson<{
    id?: string;
    blockTimeStamp?: number;
    blockNumber?: number;
    receipt?: { result?: string };
    log?: { address: string; topics: string[]; data: string }[];
  }>(`${rpcUrl(c)}/walletsolidity/gettransactioninfobyid`, {
    method: "POST",
    headers: tronHeaders(c),
    body: JSON.stringify({ value: hash.replace(/^0x/, "") }),
    timeoutMs: 20000,
  });
  if (!info?.id) return { ok: false, pending: true, reason: "Transaction not confirmed yet. Try again in a minute." };
  if (info.receipt?.result && info.receipt.result !== "SUCCESS") return { ok: false, reason: "This transaction failed on the blockchain." };
  const want = tronToHex(address);
  const contract = c.net.tokens[token]?.contract;
  const contractHex = contract ? tronToHex(contract) : null;
  let units = BigInt(0);
  for (const l of info.log ?? []) {
    if (!contractHex || l.address.toLowerCase().replace(/^41/, "") !== contractHex) continue;
    if (("0x" + (l.topics?.[0] ?? "")).toLowerCase() !== TRANSFER_TOPIC) continue;
    if ((l.topics?.[2] ?? "").slice(-40).toLowerCase() !== want) continue;
    units += BigInt("0x" + (l.data || "0"));
  }
  if (!units) return { ok: false, reason: `This transaction didn't send ${token} to the payment address.` };
  return { ok: true, units, token, block: info.blockNumber, time: info.blockTimeStamp ? Math.floor(info.blockTimeStamp / 1000) : undefined };
}

// ── Solana ──────────────────────────────────────────────────────────────────

interface TokenBalance {
  accountIndex: number;
  mint: string;
  owner?: string;
  uiTokenAmount: { amount: string };
}
interface SolTx {
  blockTime: number | null;
  meta: { err: unknown; preTokenBalances?: TokenBalance[]; postTokenBalances?: TokenBalance[] } | null;
}

/** How much of `mint` the owner received in a transaction (post − pre balance). */
function solDelta(tx: SolTx, owner: string, mint: string): bigint {
  const sum = (list: TokenBalance[] | undefined) =>
    (list ?? []).filter((b) => b.owner === owner && b.mint === mint).reduce((n, b) => n + BigInt(b.uiTokenAmount.amount), BigInt(0));
  return sum(tx.meta?.postTokenBalances) - sum(tx.meta?.preTokenBalances);
}

async function solGetTx(c: ChainCtx, sig: string): Promise<SolTx | null> {
  return rpc<SolTx | null>(rpcUrl(c), "getTransaction", [
    sig,
    { encoding: "jsonParsed", commitment: "finalized", maxSupportedTransactionVersion: 1 },
  ]);
}

/** Incoming SPL transfers to `owner` since `sinceSecs`, skipping signatures in `skip`. Bounded per call. */
export async function solanaScan(c: ChainCtx, owner: string, sinceSecs: number, skip: Set<string>): Promise<Transfer[]> {
  const out: Transfer[] = [];
  let fetched = 0;
  for (const t of c.cfg.tokens) {
    const mint = c.net.tokens[t]?.contract;
    if (!mint) continue;
    const accts = await rpc<{ value: { pubkey: string }[] }>(rpcUrl(c), "getTokenAccountsByOwner", [
      owner,
      { mint },
      { encoding: "jsonParsed", commitment: "finalized" },
    ]);
    for (const a of accts.value ?? []) {
      const sigs = await rpc<{ signature: string; blockTime: number | null; err: unknown }[]>(rpcUrl(c), "getSignaturesForAddress", [
        a.pubkey,
        { limit: 25, commitment: "finalized" },
      ]);
      for (const s of sigs) {
        if (s.err || (s.blockTime && s.blockTime < sinceSecs) || skip.has(s.signature)) continue;
        if (++fetched > 12) return out; // keep each check light; the next poll continues
        const tx = await solGetTx(c, s.signature);
        if (!tx || tx.meta?.err) continue;
        const units = solDelta(tx, owner, mint);
        if (units > BigInt(0)) out.push({ txHash: s.signature, token: t, to: owner, units, time: tx.blockTime ?? undefined });
      }
    }
  }
  return out;
}

async function solanaVerify(c: ChainCtx, sig: string, owner: string, token: TokenSymbol): Promise<TxCheck> {
  const mint = c.net.tokens[token]?.contract;
  if (!mint) return { ok: false, reason: "Token not supported on this network." };
  const tx = await solGetTx(c, sig);
  if (!tx) return { ok: false, pending: true, reason: "Transaction not finalized yet. Try again in a minute." };
  if (tx.meta?.err) return { ok: false, reason: "This transaction failed on the blockchain." };
  const units = solDelta(tx, owner, mint);
  if (units <= BigInt(0)) return { ok: false, reason: `This transaction didn't send ${token} to the payment address.` };
  return { ok: true, units, token, time: tx.blockTime ?? undefined };
}

// ── Dispatch ────────────────────────────────────────────────────────────────

export function normalizeTxHash(kind: NetworkInfo["kind"], hash: string): string | null {
  const h = hash.trim();
  if (kind === "evm") return /^0x[0-9a-fA-F]{64}$/.test(h) ? h.toLowerCase() : null;
  if (kind === "tron") return /^(0x)?[0-9a-fA-F]{64}$/.test(h) ? h.replace(/^0x/, "").toLowerCase() : null;
  return /^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(h) ? h : null;
}

export async function verifyTransfer(c: ChainCtx, hash: string, address: string, token: TokenSymbol): Promise<TxCheck> {
  if (c.net.kind === "evm") return evmVerify(c, hash, address, token);
  if (c.net.kind === "tron") return tronVerify(c, hash, address, token);
  return solanaVerify(c, hash, address, token);
}

/** Checks the RPC endpoint answers (used by the admin "Test" button). */
export async function pingNetwork(c: ChainCtx): Promise<string> {
  if (c.net.kind === "evm") return `block ${await evmHead(c)}`;
  if (c.net.kind === "tron") {
    const b = await fetchJson<{ block_header?: { raw_data?: { number?: number } } }>(`${rpcUrl(c)}/wallet/getnowblock`, {
      method: "POST",
      headers: tronHeaders(c),
      timeoutMs: 15000,
    });
    return `block ${b.block_header?.raw_data?.number ?? "?"}`;
  }
  return `slot ${await rpc<number>(rpcUrl(c), "getSlot", [{ commitment: "finalized" }])}`;
}
