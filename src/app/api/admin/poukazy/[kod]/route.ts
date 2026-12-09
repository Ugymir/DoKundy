import { isAdmin } from "@/lib/poukaz/auth";
import { normalizeVoucherCode } from "@/lib/poukaz/codes";
import { getVoucherByCode, markVoucherUnused, markVoucherUsed } from "@/lib/poukaz/db";
import { cfEnv, json, sameOrigin } from "@/lib/poukaz/env";

/** use – označit poukaz jako použitý (atomicky, jen jednou); unuse – vrátit omyl. */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/poukazy/[kod]">) {
  if (!sameOrigin(req)) return json({ error: "Neplatný požadavek." }, 403);
  if (!(await isAdmin())) return json({ error: "Nejste přihlášeni." }, 401);

  const code = normalizeVoucherCode(decodeURIComponent((await ctx.params).kod));
  if (!code) return json({ error: "Neplatný kód poukazu." }, 400);
  const body = (await req.json().catch(() => null)) as { action?: unknown } | null;
  const env = await cfEnv();

  if (body?.action === "use") {
    const ok = await markVoucherUsed(env.DB, code);
    const voucher = await getVoucherByCode(env.DB, code);
    if (!voucher) return json({ error: "Poukaz neexistuje." }, 404);
    if (!ok) {
      if (voucher.status !== "paid") return json({ error: "Poukaz není zaplacený.", voucher }, 409);
      return json({ error: "Poukaz už byl použit.", voucher }, 409);
    }
    return json({ ok: true, voucher });
  }
  if (body?.action === "unuse") {
    await markVoucherUnused(env.DB, code);
    return json({ ok: true, voucher: await getVoucherByCode(env.DB, code) });
  }
  return json({ error: "Neznámá akce." }, 400);
}
