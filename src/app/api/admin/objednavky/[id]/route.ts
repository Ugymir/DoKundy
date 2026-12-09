import { isAdmin } from "@/lib/poukaz/auth";
import { deleteOrder, getOrderById, markPaid } from "@/lib/poukaz/db";
import { cfEnv, json, requestOrigin, sameOrigin } from "@/lib/poukaz/env";
import { sendVouchers } from "@/lib/poukaz/service";

/**
 * Akce nad objednávkou:
 *   confirm – potvrdit platbu → stav paid → PDF poukazy + e-mail č. 2
 *   resend  – znovu poslat poukazy (jen zaplacená)
 *   delete  – smazat objednávku i poukazy
 */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/objednavky/[id]">) {
  if (!sameOrigin(req)) return json({ error: "Neplatný požadavek." }, 403);
  if (!(await isAdmin())) return json({ error: "Nejste přihlášeni." }, 401);

  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return json({ error: "Neplatné ID." }, 400);
  const body = (await req.json().catch(() => null)) as { action?: unknown } | null;
  const action = body?.action;

  const env = await cfEnv();
  const order = await getOrderById(env.DB, id);
  if (!order) return json({ error: "Objednávka neexistuje (možná už byla smazána)." }, 404);
  const origin = requestOrigin(req);

  if (action === "confirm" || action === "resend") {
    if (action === "resend" && order.status !== "paid") return json({ error: "Objednávka není zaplacená." }, 409);
    if (action === "confirm") await markPaid(env.DB, id);
    const res = await sendVouchers(env, id, origin);
    if (!res.ok) {
      return json(
        { error: `Platba je uložená, ale poukazy se nepodařilo odeslat: ${res.error}`, paid: true },
        502,
      );
    }
    return json({ ok: true });
  }

  if (action === "delete") {
    await deleteOrder(env.DB, id);
    return json({ ok: true });
  }

  return json({ error: "Neznámá akce." }, 400);
}
