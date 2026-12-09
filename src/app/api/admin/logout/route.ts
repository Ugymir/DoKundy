import { cookies } from "next/headers";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/poukaz/auth";
import { json, sameOrigin } from "@/lib/poukaz/env";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Neplatný požadavek." }, 403);
  (await cookies()).set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return json({ ok: true });
}
