import "server-only";
import { getOrderById, markSendError, markSent, type OrderWithVouchers } from "./db";
import { ADMIN_NOTIFY_EMAIL, adminNotifyEmail, mailErrorMessage, orderReceivedEmail, sendMail, vouchersEmail } from "./email";
import { loadVoucherAssets, renderVoucherPdf } from "./pdf";

/** Statické soubory (podklad, fonty) – v produkci přes binding ASSETS, v `next dev` přes HTTP. */
function assetFetcher(env: CloudflareEnv, origin: string) {
  return async (path: string): Promise<ArrayBuffer> => {
    const url = new URL(path, origin);
    try {
      const res = await env.ASSETS?.fetch(new Request(url));
      if (res?.ok) return res.arrayBuffer();
    } catch {
      // binding v dev režimu nemusí existovat
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Nepodařilo se načíst ${path} (${res.status})`);
    return res.arrayBuffer();
  };
}

/** E-mail č. 1 zákazníkovi + notifikace mně. Chyba se jen zaloguje – objednávka už je uložená. */
export async function sendOrderEmails(env: CloudflareEnv, order: OrderWithVouchers): Promise<{ customer: boolean; admin: boolean }> {
  const result = { customer: false, admin: false };
  try {
    const m = await orderReceivedEmail(order);
    await sendMail(env, { to: order.buyer_email, ...m });
    result.customer = true;
  } catch (err) {
    console.error("E-mail č. 1 se nepodařilo odeslat", order.vs, mailErrorMessage(err));
  }
  try {
    await sendMail(env, { to: ADMIN_NOTIFY_EMAIL, replyTo: order.buyer_email, ...adminNotifyEmail(order) });
    result.admin = true;
  } catch (err) {
    console.error("Notifikaci o objednávce se nepodařilo odeslat", order.vs, mailErrorMessage(err));
  }
  return result;
}

/** Vygeneruje PDF poukazy a pošle e-mail č. 2. Výsledek zapíše k objednávce. */
export async function sendVouchers(env: CloudflareEnv, orderId: number, origin: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const order = await getOrderById(env.DB, orderId);
  if (!order) return { ok: false, error: "Objednávka neexistuje." };
  if (order.status !== "paid") return { ok: false, error: "Objednávka ještě není zaplacená." };
  try {
    const assets = await loadVoucherAssets(assetFetcher(env, origin));
    const pdfs = [];
    for (const v of order.vouchers) {
      pdfs.push({ code: v.code, content: await renderVoucherPdf({ code: v.code, recipient: v.recipient_name, dedication: v.dedication }, assets) });
    }
    await sendMail(env, { to: order.buyer_email, ...vouchersEmail(order, pdfs) });
    await markSent(env.DB, order.id);
    return { ok: true };
  } catch (err) {
    const msg = mailErrorMessage(err);
    console.error("Poukazy se nepodařilo odeslat", order.vs, msg);
    await markSendError(env.DB, order.id, msg);
    return { ok: false, error: msg };
  }
}
