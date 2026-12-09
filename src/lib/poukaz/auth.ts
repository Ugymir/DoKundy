import "server-only";
import { cookies } from "next/headers";
import { cfEnv } from "./env";

/**
 * Přihlášení do /admin: jedno heslo (secret ADMIN_PASSWORD), žádné účty.
 * Session = podepsaná cookie `<expirace>.<HMAC-SHA256(SESSION_SECRET)>`, nic se neukládá do DB.
 * Změnou SESSION_SECRET se okamžitě odhlásí všechna zařízení.
 */
export const SESSION_COOKIE = "__Host-ch_admin";
const SESSION_MS = 14 * 24 * 3600_000;

const enc = new TextEncoder();

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function b64url(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function b64urlDecode(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function requireSecret(env: CloudflareEnv): string {
  const s = env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("Chybí secret SESSION_SECRET (aspoň 16 znaků).");
  return s;
}

/** Porovnání hesla v konstantním čase: porovnávají se HMAC obou řetězců. */
export async function passwordMatches(env: CloudflareEnv, input: string): Promise<boolean> {
  const expected = env.ADMIN_PASSWORD;
  if (!expected) throw new Error("Chybí secret ADMIN_PASSWORD.");
  const key = await hmacKey(requireSecret(env));
  const a = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(input)));
  const b = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(expected)));
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function createSessionValue(env: CloudflareEnv): Promise<{ value: string; maxAge: number }> {
  const exp = String(Date.now() + SESSION_MS);
  const key = await hmacKey(requireSecret(env));
  const sig = b64url(await crypto.subtle.sign("HMAC", key, enc.encode(`admin.${exp}`)));
  return { value: `${exp}.${sig}`, maxAge: SESSION_MS / 1000 };
}

async function sessionValid(env: CloudflareEnv, value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  try {
    const key = await hmacKey(requireSecret(env));
    return await crypto.subtle.verify("HMAC", key, b64urlDecode(sig), enc.encode(`admin.${exp}`));
  } catch {
    return false;
  }
}

/** Pro server komponenty a route handlery. */
export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return sessionValid(await cfEnv(), store.get(SESSION_COOKIE)?.value);
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: true,
  // Lax: odkaz z QR kódu (top-level GET z jiné aplikace) cookie pošle, cizí POST ne.
  sameSite: "lax" as const,
  path: "/",
};
