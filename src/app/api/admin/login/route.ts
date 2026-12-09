import { cookies } from "next/headers";
import { SESSION_COOKIE, createSessionValue, passwordMatches, sessionCookieOptions } from "@/lib/poukaz/auth";
import { cfEnv, clientIp, json, sameOrigin } from "@/lib/poukaz/env";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Neplatný požadavek." }, 403);
  const env = await cfEnv();
  const { success } = await env.LOGIN_LIMIT.limit({ key: clientIp(req) });
  if (!success) return json({ error: "Příliš mnoho pokusů. Zkuste to za minutu." }, 429);

  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  if (!password || !(await passwordMatches(env, password))) {
    return json({ error: "Špatné heslo." }, 401);
  }
  const { value, maxAge } = await createSessionValue(env);
  (await cookies()).set(SESSION_COOKIE, value, { ...sessionCookieOptions, maxAge });
  return json({ ok: true });
}
