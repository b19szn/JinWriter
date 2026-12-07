import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Encrypts gateway API keys before they're stored in the database (AES-256-GCM).
// The key comes from APP_SECRET. If that isn't set, a key derived from the database
// URL is used instead, so the admin panel still works; each ciphertext records which
// key it used, so adding APP_SECRET later doesn't break keys saved earlier.

type KeyId = "a" | "d";

function keyFor(id: KeyId): Buffer | null {
  const source =
    id === "a" ? process.env.APP_SECRET : (process.env.DATABASE_URL ?? process.env.JINWRITER_DATABASE_URL);
  if (!source) return null;
  return createHash("sha256").update(`jinwriter-secretbox:${source}`).digest();
}

/** Which key new secrets are encrypted with. "d" means APP_SECRET is missing (shown as a warning). */
export const activeKeyId = (): KeyId => (process.env.APP_SECRET ? "a" : "d");

export function seal(value: Record<string, string>): string {
  const id = activeKeyId();
  const key = keyFor(id);
  if (!key) throw new Error("No encryption key available (set APP_SECRET)");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return ["v1", id, iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

/** Returns {} if there's nothing stored or it can't be decrypted (e.g. the key changed). */
export function open(sealed: string | null | undefined): Record<string, string> {
  if (!sealed) return {};
  try {
    const [v, id, iv, tag, data] = sealed.split(".");
    if (v !== "v1" || (id !== "a" && id !== "d")) return {};
    const key = keyFor(id);
    if (!key) return {};
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    const text = Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (err) {
    console.error("[secretbox] Could not decrypt stored secrets", err);
    return {};
  }
}
