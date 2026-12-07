// Gateway settings shapes. Client-safe: never put secret values in these types' public views.
import { NETWORKS, TOKENS, type TokenSymbol } from "./networks";
import type { ProviderId } from "./shared";

export interface CryptoNetworkConfig {
  enabled: boolean;
  address: string;
  tokens: TokenSymbol[];
  confirmations: number;
  rpcUrl: string;
}

export interface ManualMethod {
  id: string;
  name: string;
  instructions: string;
  enabled: boolean;
}

export interface GatewayConfigs {
  stripe: Record<string, never>;
  paddle: { clientToken: string };
  cryptomus: { merchantId: string; lifetimeMinutes: number };
  crypto: { windowMinutes: number; networks: Record<string, CryptoNetworkConfig> };
  manual: { methods: ManualMethod[] };
}

/** Secret fields per gateway (stored encrypted, never sent to the browser). */
export const SECRET_FIELDS = {
  stripe: ["secretKey", "webhookSecret"],
  paddle: ["apiKey", "webhookSecret"],
  cryptomus: ["apiKey"],
  crypto: ["tronApiKey"],
  manual: [],
} as const satisfies Record<ProviderId, readonly string[]>;

export type Mode = "test" | "live";

/** What the admin page receives: config plus which secrets are set (and their last 4 chars). */
export interface GatewayAdminView<K extends ProviderId = ProviderId> {
  id: K;
  enabled: boolean;
  mode: Mode;
  config: GatewayConfigs[K];
  secrets: Record<string, { set: boolean; hint: string }>;
  /** Extra non-secret facts, e.g. Stripe's mode detected from the key. */
  info: Record<string, string>;
  updatedAt: string | null;
}

const clampInt = (v: unknown, min: number, max: number, dflt: number) => {
  const n = typeof v === "number" ? v : Number.parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : dflt;
};
const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const DEFAULT_CONFIGS: GatewayConfigs = {
  stripe: {},
  paddle: { clientToken: "" },
  cryptomus: { merchantId: "", lifetimeMinutes: 60 },
  crypto: { windowMinutes: 60, networks: {} },
  manual: { methods: [] },
};

/** Coerce stored JSON into a valid config (unknown fields dropped, missing ones defaulted). */
export function normalizeConfig<K extends ProviderId>(id: K, raw: unknown): GatewayConfigs[K] {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  switch (id) {
    case "paddle":
      return { clientToken: str(r.clientToken, 200) } as GatewayConfigs[K];
    case "cryptomus":
      return {
        merchantId: str(r.merchantId, 100),
        lifetimeMinutes: clampInt(r.lifetimeMinutes, 5, 720, 60),
      } as GatewayConfigs[K];
    case "crypto": {
      const nets = (r.networks && typeof r.networks === "object" ? r.networks : {}) as Record<string, Record<string, unknown>>;
      const networks: Record<string, CryptoNetworkConfig> = {};
      for (const n of NETWORKS) {
        const c = nets[n.id] ?? {};
        const tokens = Array.isArray(c.tokens)
          ? TOKENS.filter((t) => (c.tokens as unknown[]).includes(t) && n.tokens[t])
          : (Object.keys(n.tokens) as TokenSymbol[]);
        networks[n.id] = {
          enabled: c.enabled === true,
          address: str(c.address, 100),
          tokens,
          confirmations: clampInt(c.confirmations, 1, 200, n.defaultConfirmations),
          rpcUrl: str(c.rpcUrl, 300),
        };
      }
      return { windowMinutes: clampInt(r.windowMinutes, 15, 1440, 60), networks } as GatewayConfigs[K];
    }
    case "manual": {
      const list = Array.isArray(r.methods) ? r.methods : [];
      const methods: ManualMethod[] = list
        .filter((m): m is Record<string, unknown> => Boolean(m) && typeof m === "object")
        .map((m) => ({
          id: str(m.id, 40) || Math.random().toString(36).slice(2, 10),
          name: str(m.name, 80),
          instructions: str(m.instructions, 2000),
          enabled: m.enabled !== false,
        }))
        .filter((m) => m.name)
        .slice(0, 20);
      return { methods } as GatewayConfigs[K];
    }
    default:
      return {} as GatewayConfigs[K];
  }
}

export const GATEWAY_META: Record<ProviderId, { title: string; checkoutLabel: string; blurb: string }> = {
  stripe: {
    title: "Stripe",
    checkoutLabel: "Credit or debit card",
    blurb: "Cards, Apple Pay and Google Pay. Renews automatically every month or year.",
  },
  paddle: {
    title: "Paddle",
    checkoutLabel: "Card, PayPal & more",
    blurb: "Paddle handles sales tax as merchant of record. Renews automatically.",
  },
  cryptomus: {
    title: "Cryptomus",
    checkoutLabel: "Crypto (100+ coins)",
    blurb: "Pay with BTC, ETH, USDT and many more through Cryptomus.",
  },
  crypto: {
    title: "USDT / USDC",
    checkoutLabel: "USDT or USDC",
    blurb: "Send stablecoins straight to our wallet. Confirmed automatically on the blockchain.",
  },
  manual: {
    title: "Manual payment",
    checkoutLabel: "Manual payment",
    blurb: "Pay by bank transfer or another listed method. Activated after we check it.",
  },
};
