import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Bindingy a secrets z wrangler.jsonc (typy v cloudflare-env.d.ts, `npm run cf-typegen`). */
export async function cfEnv(): Promise<CloudflareEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env;
}

/** Spustí práci na pozadí po odeslání odpovědi (Workers ctx.waitUntil). */
export async function runInBackground(task: Promise<unknown>): Promise<void> {
  const { ctx } = await getCloudflareContext({ async: true });
  if (ctx?.waitUntil) ctx.waitUntil(task);
  else await task;
}

/** IP klienta pro rate limit (Cloudflare ji posílá v hlavičce). */
export function clientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}

/** Veřejný origin požadavku (OpenNext může mít v req.url interní host). */
export function requestOrigin(req: Request): string {
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? url.host;
  const proto = req.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return `${proto}://${host}`;
}

/** Ochrana proti CSRF: POST musí přijít ze stejného originu. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const host = new URL(origin).host;
    // OpenNext může přepsat req.url (interní host) → porovnat i s hlavičkou Host
    const candidates = [req.headers.get("host"), req.headers.get("x-forwarded-host"), new URL(req.url).host];
    return candidates.some((h) => h && h === host);
  } catch {
    return false;
  }
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}
