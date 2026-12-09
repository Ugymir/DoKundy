import { isAdmin } from "@/lib/poukaz/auth";
import { deleteExpired } from "@/lib/poukaz/db";
import { cfEnv, json, sameOrigin } from "@/lib/poukaz/env";

/** Hromadně smaže nezaplacené objednávky starší než ORDER_EXPIRY_DAYS. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Neplatný požadavek." }, 403);
  if (!(await isAdmin())) return json({ error: "Nejste přihlášeni." }, 401);
  const env = await cfEnv();
  const deleted = await deleteExpired(env.DB);
  return json({ ok: true, deleted });
}
