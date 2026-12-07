import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { open } from "./secretbox";
import { PROVIDERS, type ProviderId } from "./shared";
import {
  DEFAULT_CONFIGS,
  normalizeConfig,
  SECRET_FIELDS,
  type GatewayAdminView,
  type GatewayConfigs,
  type Mode,
} from "./gateways-shared";
import { networkById } from "./networks";

export * from "./gateways-shared";

export interface Gateway<K extends ProviderId = ProviderId> {
  id: K;
  enabled: boolean;
  mode: Mode;
  config: GatewayConfigs[K];
  /** Decrypted secrets. Server-only: never pass this object to a client component. */
  secrets: Record<string, string>;
  updatedAt: Date | null;
}

interface Row {
  id: string;
  enabled: boolean;
  mode: string;
  config: unknown;
  secrets: string | null;
  updated_at: Date;
}

const loadAll = cache(async (): Promise<Map<string, Row>> => {
  const rows = await db()<Row[]>`select id, enabled, mode, config, secrets, updated_at from payment_gateways`;
  return new Map(rows.map((r) => [r.id, r]));
});

export async function getGateway<K extends ProviderId>(id: K): Promise<Gateway<K>> {
  const row = (await loadAll()).get(id);
  return {
    id,
    enabled: row?.enabled ?? false,
    mode: row?.mode === "live" ? "live" : "test",
    config: normalizeConfig(id, row?.config ?? DEFAULT_CONFIGS[id]),
    secrets: open(row?.secrets),
    updatedAt: row?.updated_at ?? null,
  };
}

/** Same as getGateway but reads fresh from the database (for webhooks and checks after a save). */
export async function getGatewayFresh<K extends ProviderId>(id: K): Promise<Gateway<K>> {
  const rows = await db()<Row[]>`select id, enabled, mode, config, secrets, updated_at from payment_gateways where id = ${id}`;
  const row = rows[0];
  return {
    id,
    enabled: row?.enabled ?? false,
    mode: row?.mode === "live" ? "live" : "test",
    config: normalizeConfig(id, row?.config ?? DEFAULT_CONFIGS[id]),
    secrets: open(row?.secrets),
    updatedAt: row?.updated_at ?? null,
  };
}

/** Why a gateway can't take payments yet, or null if it's ready. */
export function gatewayProblem(g: Gateway): string | null {
  switch (g.id) {
    case "stripe":
      if (!g.secrets.secretKey) return "Add your Stripe secret key.";
      if (!g.secrets.webhookSecret) return "Set up the Stripe webhook.";
      return null;
    case "paddle": {
      const c = g.config as GatewayConfigs["paddle"];
      if (!g.secrets.apiKey) return "Add your Paddle API key.";
      if (!c.clientToken) return "Add your Paddle client-side token.";
      if (!g.secrets.webhookSecret) return "Set up the Paddle webhook.";
      return null;
    }
    case "cryptomus": {
      const c = g.config as GatewayConfigs["cryptomus"];
      if (!c.merchantId || !g.secrets.apiKey) return "Add your Cryptomus merchant ID and payment API key.";
      return null;
    }
    case "crypto": {
      const c = g.config as GatewayConfigs["crypto"];
      const ready = Object.entries(c.networks).some(([id, n]) => n.enabled && n.address && n.tokens.length && networkById(id));
      return ready ? null : "Turn on at least one network with a wallet address.";
    }
    case "manual": {
      const c = g.config as GatewayConfigs["manual"];
      return c.methods.some((m) => m.enabled) ? null : "Add at least one payment method.";
    }
  }
  return null;
}

/** Gateways people can pay with right now (enabled and fully configured). */
export async function getUsableGateways(): Promise<Gateway[]> {
  try {
    const all = await Promise.all(PROVIDERS.map((p) => getGateway(p)));
    return all.filter((g) => g.enabled && !gatewayProblem(g));
  } catch (err) {
    console.error("[billing] Could not read gateways", err);
    return [];
  }
}

const hint = (v: string) => (v.length > 8 ? `…${v.slice(-4)}` : "set");

export function adminView<K extends ProviderId>(g: Gateway<K>): GatewayAdminView<K> {
  const secrets: Record<string, { set: boolean; hint: string }> = {};
  for (const f of SECRET_FIELDS[g.id] as readonly string[]) {
    const v = g.secrets[f] ?? "";
    secrets[f] = { set: Boolean(v), hint: v ? hint(v) : "" };
  }
  const info: Record<string, string> = {};
  if (g.id === "stripe" && g.secrets.secretKey) {
    info.mode = g.secrets.secretKey.startsWith("sk_live_") || g.secrets.secretKey.startsWith("rk_live_") ? "live" : "test";
  }
  if (g.secrets.webhookId) info.webhookId = g.secrets.webhookId;
  const problem = gatewayProblem(g);
  if (problem) info.problem = problem;
  return {
    id: g.id,
    enabled: g.enabled,
    mode: g.mode,
    config: g.config,
    secrets,
    info,
    updatedAt: g.updatedAt ? g.updatedAt.toISOString() : null,
  };
}
