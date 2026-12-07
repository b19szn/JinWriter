// Display helpers for payments (client-safe).
import { networkById } from "./networks";
import { networkLabel, type PaymentStatus } from "./shared";

export const STATUS_TONE: Record<PaymentStatus, "neutral" | "ink" | "green" | "amber" | "red"> = {
  pending: "amber",
  review: "ink",
  paid: "green",
  failed: "red",
  expired: "neutral",
  canceled: "neutral",
};

export function methodLabel(p: {
  provider: string;
  crypto_network?: string | null;
  crypto_token?: string | null;
  manual_method?: string | null;
}): string {
  switch (p.provider) {
    case "stripe":
      return "Card (Stripe)";
    case "paddle":
      return "Paddle";
    case "cryptomus":
      return "Cryptomus";
    case "crypto": {
      const net = p.crypto_network ? networkById(p.crypto_network) : null;
      return `${p.crypto_token ?? "Crypto"} · ${net ? networkLabel(net.name, net.standard) : p.crypto_network ?? ""}`;
    }
    case "manual":
      return p.manual_method ?? "Manual";
    default:
      return p.provider;
  }
}
