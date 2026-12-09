import { salesOpen } from "@/config/poukaz";
import { createOrder } from "@/lib/poukaz/db";
import { cfEnv, clientIp, json, runInBackground, sameOrigin } from "@/lib/poukaz/env";
import { sendOrderEmails } from "@/lib/poukaz/service";
import { hasErrors, normalizeOrder, validateOrder } from "@/lib/poukaz/validate";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "Neplatný požadavek." }, 403);

  const env = await cfEnv();
  const { success } = await env.ORDER_LIMIT.limit({ key: clientIp(req) });
  if (!success) return json({ error: "Příliš mnoho objednávek najednou. Zkuste to prosím za minutu." }, 429);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Neplatná data formuláře." }, 400);
  }

  // Honeypot: skryté pole vyplní jen robot → tvářit se jako úspěch, nic neuložit.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return json({ ok: true, token: "dekujeme" });
  }

  if (!salesOpen()) return json({ error: "Prodej poukazů v rámci vánoční akce už skončil." }, 410);

  const input = normalizeOrder(body);
  const errors = validateOrder(input);
  if (hasErrors(errors)) return json({ error: "Zkontrolujte prosím vyplněné údaje.", errors }, 400);

  let order;
  try {
    order = await createOrder(env.DB, input);
  } catch (err) {
    console.error("Uložení objednávky selhalo", err);
    return json({ error: "Objednávku se nepodařilo uložit. Zkuste to prosím znovu za chvíli." }, 500);
  }

  // E-maily až po odeslání odpovědi – zákazník nečeká na poštu.
  await runInBackground(sendOrderEmails(env, order));

  return json({ ok: true, token: order.public_token });
}
