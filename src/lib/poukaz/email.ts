import "server-only";
import {
  BANK_ACCOUNT,
  FROM_EMAIL,
  FROM_NAME,
  ORDER_EXPIRY_DAYS,
  SELLER,
  SITE_URL,
  VOUCHER_PRICE_CZK,
  VOUCHER_VALIDITY_TEXT,
  accountDisplay,
  formatCzk,
} from "@/config/poukaz";
import { ADMIN_NOTIFY_EMAIL } from "@/config/poukaz.server";
import type { OrderWithVouchers } from "./db";
import { expiresAt } from "./db";
import { formatIban } from "./iban";
import { qrMatrix, qrPng } from "./qr";
import { spayd } from "./spayd";

// ---------- pomocné ----------

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Do hlaviček (předmět) nesmí projít konce řádků. */
function header(s: string): string {
  return s.replace(/[\r\n]+/g, " ").trim();
}

export function formatDate(iso: string | Date): string {
  return new Intl.DateTimeFormat("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", year: "numeric" }).format(
    typeof iso === "string" ? new Date(iso) : iso,
  );
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("cs-CZ", {
    timeZone: "Europe/Prague",
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

const voucherWord = (n: number) => (n === 1 ? "poukaz" : n < 5 ? "poukazy" : "poukazů");

const BRAND = {
  bg: "#eef2f4",
  card: "#ffffff",
  night: "#0b1720",
  ink: "#1a2329",
  muted: "#5b6b73",
  accent: "#f1c955",
  line: "#dde4e8",
  link: "#1f7a86",
};

/** Obal e-mailu: tabulkový layout do 600 px, inline styly (kvůli Outlooku a Gmailu). */
function layout(title: string, body: string, preheader: string): string {
  return `<!DOCTYPE html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};">
<tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${BRAND.card};border-radius:12px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:${BRAND.ink};font-size:16px;line-height:1.55;">
    <tr><td style="background:${BRAND.night};padding:20px 28px;">
      <span style="font-family:'Arial Narrow',Arial,sans-serif;font-weight:bold;font-size:20px;letter-spacing:2px;color:#ffffff;">CYKLOHOMELESS</span>
      <span style="font-size:13px;color:${BRAND.accent};padding-left:8px;">dárkové poukazy</span>
    </td></tr>
    <tr><td style="padding:28px 28px 8px;">
${body}
    </td></tr>
    <tr><td style="padding:20px 28px 28px;border-top:1px solid ${BRAND.line};font-size:13px;color:${BRAND.muted};">
      ${esc(SELLER.name)} · IČO ${esc(SELLER.ico)} · ${esc(SELLER.address)}<br>
      <a href="${SITE_URL}/obchodni-podminky-poukazy" style="color:${BRAND.link};">Obchodní podmínky</a> ·
      <a href="${SITE_URL}/ochrana-osobnich-udaju" style="color:${BRAND.link};">Ochrana osobních údajů</a> ·
      <a href="${SITE_URL}" style="color:${BRAND.link};">cyklohomeless.cz</a>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

/** Odesílací adresa je no-reply – kontakt pro dotazy a žádosti o vrácení peněz. */
function noReplyHtml(): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;background:#f7f9fa;border:1px solid ${BRAND.line};border-radius:10px;">
    <tr><td style="padding:14px 16px;font-size:14px;line-height:1.5;color:${BRAND.ink};">
      <strong>Na tento e-mail prosím neodpovídejte</strong> – adresa ${esc(FROM_EMAIL)} slouží jen k odesílání.
      S jakýmkoli dotazem nebo žádostí o vrácení peněz nám napište na
      <a href="mailto:${esc(SELLER.email)}" style="color:${BRAND.link};font-weight:bold;">${esc(SELLER.email)}</a>.
    </td></tr>
  </table>`;
}
const NO_REPLY_TEXT = `Na tento e-mail prosím neodpovídejte – adresa ${FROM_EMAIL} slouží jen k odesílání. S jakýmkoli dotazem nebo žádostí o vrácení peněz nám napište na ${SELLER.email}.`;

function h1(s: string) {
  return `<h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:${BRAND.ink};">${s}</h1>`;
}

function p(s: string, style = "") {
  return `<p style="margin:0 0 14px;${style}">${s}</p>`;
}

function recapTable(o: OrderWithVouchers): string {
  const rows = o.vouchers
    .map(
      (v, i) =>
        `<tr><td style="padding:6px 0;border-bottom:1px solid ${BRAND.line};">${i + 1}. ${esc(v.recipient_name)}${v.dedication ? `<br><span style="color:${BRAND.muted};font-size:14px;">„${esc(v.dedication)}“</span>` : ""}</td><td align="right" valign="top" style="padding:6px 0;border-bottom:1px solid ${BRAND.line};white-space:nowrap;">${formatCzk(VOUCHER_PRICE_CZK)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;font-size:15px;">
    <tr><td colspan="2" style="padding:0 0 6px;font-size:13px;color:${BRAND.muted};text-transform:uppercase;letter-spacing:1px;">Poukazy pro</td></tr>
    ${rows}
    <tr><td style="padding:10px 0 0;font-weight:bold;">Celkem (${o.quantity} ${voucherWord(o.quantity)})</td><td align="right" style="padding:10px 0 0;font-weight:bold;">${formatCzk(o.amount_czk)}</td></tr>
  </table>`;
}

function paymentBox(o: OrderWithVouchers): string {
  const row = (k: string, v: string, big = false) =>
    `<tr><td style="padding:3px 12px 3px 0;color:${BRAND.muted};font-size:14px;white-space:nowrap;">${k}</td><td style="padding:3px 0;font-size:${big ? 20 : 15}px;font-weight:bold;">${v}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f9fa;border:1px solid ${BRAND.line};border-radius:10px;margin:0 0 18px;">
    <tr><td style="padding:18px;">
      <!-- QR a údaje jako inline-block: na širokém displeji vedle sebe, na mobilu pod sebou -->
      <div style="display:inline-block;vertical-align:top;width:170px;margin:0 16px 12px 0;">
        <img src="cid:qr-platba" width="160" height="160" alt="QR platba" style="display:block;width:160px;height:160px;border:0;">
        <div style="font-size:12px;color:${BRAND.muted};padding-top:6px;text-align:center;width:160px;">Naskenujte v bankovní aplikaci</div>
      </div>
      <div style="display:inline-block;vertical-align:top;max-width:330px;">
        <table role="presentation" cellpadding="0" cellspacing="0">
          ${row("Číslo účtu", accountDisplay())}
          ${row("IBAN", formatIban(BANK_ACCOUNT.iban))}
          ${row("Částka", formatCzk(o.amount_czk), true)}
          ${row("Variabilní symbol", o.vs, true)}
          ${row("Splatnost", formatDate(expiresAt(o)))}
        </table>
      </div>
    </td></tr>
  </table>`;
}

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;"><tr><td style="background:${BRAND.accent};border-radius:8px;">
    <a href="${href}" style="display:inline-block;padding:12px 22px;font-weight:bold;color:${BRAND.night};text-decoration:none;">${label}</a>
  </td></tr></table>`;
}

// ---------- e-mail č. 1: objednávka přijata ----------

export async function orderReceivedEmail(o: OrderWithVouchers) {
  const payUrl = `${SITE_URL}/poukaz/objednavka/${o.public_token}`;
  const deadline = formatDate(expiresAt(o));
  const subject = `Objednávka dárkového poukazu – platební údaje (VS ${o.vs})`;
  const html = layout(
    subject,
    `${h1(`Děkujeme za objednávku, ${esc(o.buyer_name.split(" ")[0])}!`)}
    ${p(`Objednali jste ${o.quantity} ${voucherWord(o.quantity)} na naši cestovatelskou přednášku. Rekapitulace:`)}
    ${recapTable(o)}
    ${h1(`<span style="font-size:20px;">Jak zaplatit</span>`)}
    ${p("Nejjednodušší je naskenovat QR kód v bankovní aplikaci. Nebo zadejte platbu ručně:")}
    ${paymentBox(o)}
    ${p(`<strong>Poukaz vám pošleme do 24 hodin od přijetí platby, nepřijde tedy hned po zaplacení.</strong> Platby kontrolujeme ručně, takže prosíme o chvilku strpení.`)}
    ${p(`Nezaplacená objednávka po ${ORDER_EXPIRY_DAYS} dnech propadá – zaplaťte ji prosím do ${deadline}.`, `color:${BRAND.muted};font-size:14px;`)}
    ${button(payUrl, "Platební údaje na webu")}
    ${noReplyHtml()}
    ${p("Lukáš a Pavel, Cyklohomeless")}`,
    `Zaplaťte ${formatCzk(o.amount_czk)} s VS ${o.vs}. Poukaz pošleme do 24 h od přijetí platby.`,
  );
  const text = [
    `Děkujeme za objednávku, ${o.buyer_name}!`,
    "",
    `Poukazy (${o.quantity}× ${formatCzk(VOUCHER_PRICE_CZK)}):`,
    ...o.vouchers.map((v, i) => `  ${i + 1}. ${v.recipient_name}${v.dedication ? ` – „${v.dedication}“` : ""}`),
    `Celkem: ${formatCzk(o.amount_czk)}`,
    "",
    "PLATEBNÍ ÚDAJE",
    `Číslo účtu: ${accountDisplay()}`,
    `IBAN: ${formatIban(BANK_ACCOUNT.iban)}`,
    `Částka: ${formatCzk(o.amount_czk)}`,
    `Variabilní symbol: ${o.vs}`,
    `QR kód k platbě: ${payUrl}`,
    "",
    "Poukaz vám pošleme do 24 hodin od přijetí platby, nepřijde tedy hned po zaplacení.",
    `Nezaplacená objednávka po ${ORDER_EXPIRY_DAYS} dnech propadá – zaplaťte ji prosím do ${deadline}.`,
    "",
    NO_REPLY_TEXT,
    "",
    "Lukáš a Pavel, Cyklohomeless",
    SITE_URL,
  ]
    .filter((l) => l !== null)
    .join("\n");
  const png = await qrPng(qrMatrix(spayd({ amount: o.amount_czk, vs: o.vs }), "M"), 8, 3);
  return {
    subject,
    html,
    text,
    attachments: [{ disposition: "inline" as const, contentId: "qr-platba", filename: "qr-platba.png", type: "image/png", content: png }],
  };
}

// ---------- notifikace mně ----------

export function adminNotifyEmail(o: OrderWithVouchers) {
  const url = `${SITE_URL}/admin?stav=pending&q=${o.vs}`;
  const subject = `Nová objednávka poukazu: ${o.buyer_name} – ${formatCzk(o.amount_czk)} (VS ${o.vs})`;
  const html = layout(
    subject,
    `${h1("Nová objednávka poukazu")}
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px;font-size:15px;">
      <tr><td style="padding:3px 14px 3px 0;color:${BRAND.muted};">Kupující</td><td><strong>${esc(o.buyer_name)}</strong> &lt;${esc(o.buyer_email)}&gt;</td></tr>
      <tr><td style="padding:3px 14px 3px 0;color:${BRAND.muted};">Částka</td><td><strong>${formatCzk(o.amount_czk)}</strong> (${o.quantity}×)</td></tr>
      <tr><td style="padding:3px 14px 3px 0;color:${BRAND.muted};">VS</td><td style="font-size:20px;"><strong>${o.vs}</strong></td></tr>
      <tr><td style="padding:3px 14px 3px 0;color:${BRAND.muted};" valign="top">Poukazy pro</td><td>${o.vouchers.map((v) => `${esc(v.recipient_name)}${v.dedication ? ` <span style="color:${BRAND.muted};">– „${esc(v.dedication)}“</span>` : ""}`).join("<br>")}</td></tr>
    </table>
    ${button(url, "Otevřít v adminu")}`,
    `${o.buyer_name}, ${formatCzk(o.amount_czk)}, VS ${o.vs}`,
  );
  const text = `Nová objednávka poukazu\nKupující: ${o.buyer_name} <${o.buyer_email}>\nČástka: ${formatCzk(o.amount_czk)} (${o.quantity}×)\nVS: ${o.vs}\nPoukazy pro:\n${o.vouchers.map((v) => `  ${v.recipient_name}${v.dedication ? ` – „${v.dedication}“` : ""}`).join("\n")}\n\nAdmin: ${url}`;
  return { subject, html, text };
}

// ---------- e-mail č. 2: platba přijata + poukazy ----------

export function vouchersEmail(o: OrderWithVouchers, pdfs: { code: string; content: Uint8Array }[]) {
  const many = o.quantity > 1;
  const subject = many ? "Platba dorazila – posíláme vaše dárkové poukazy" : "Platba dorazila – posíláme váš dárkový poukaz";
  const list = o.vouchers
    .map(
      (v) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid ${BRAND.line};"><strong>${esc(v.recipient_name)}</strong><br><span style="font-family:monospace;font-size:14px;color:${BRAND.muted};">${v.code}</span></td>
         <td align="right" style="padding:8px 0;border-bottom:1px solid ${BRAND.line};"><a href="${SITE_URL}/poukaz/${v.code}" style="color:${BRAND.link};font-weight:bold;">Zobrazit poukaz</a></td></tr>`,
    )
    .join("");
  const html = layout(
    subject,
    `${h1("Platba dorazila, děkujeme!")}
    ${p(many ? `V příloze najdete ${o.quantity} dárkové poukazy ve formátu PDF – každý na jedno jméno.` : "V příloze najdete dárkový poukaz ve formátu PDF.")}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;font-size:15px;">${list}</table>
    ${h1(`<span style="font-size:20px;">Jak s poukazem naložit</span>`)}
    <ol style="margin:0 0 16px;padding-left:20px;">
      <li style="margin-bottom:6px;">Poukaz vytiskněte (formát A5 na šířku) a dejte pod stromeček, nebo PDF či odkaz rovnou přepošlete obdarovanému.</li>
      <li style="margin-bottom:6px;">Termíny přednášek najdete na <a href="${SITE_URL}/prednasky" style="color:${BRAND.link};">cyklohomeless.cz/prednasky</a>.</li>
      <li style="margin-bottom:6px;">U vstupu stačí ukázat poukaz – vytištěný nebo v mobilu. Naskenujeme QR kód a je to.</li>
    </ol>
    ${p(`Každý poukaz platí pro 1 osobu ${esc(VOUCHER_VALIDITY_TEXT)} a dá se použít jen jednou.`, `color:${BRAND.muted};font-size:14px;`)}
    ${noReplyHtml()}
    ${p("Krásné Vánoce a ať se brzy vidíme!<br>Lukáš a Pavel, Cyklohomeless")}`,
    many ? "Vaše dárkové poukazy jsou v příloze." : "Váš dárkový poukaz je v příloze.",
  );
  const text = [
    "Platba dorazila, děkujeme!",
    "",
    "Poukazy (PDF v příloze, webové verze na odkazech):",
    ...o.vouchers.map((v) => `  ${v.recipient_name} – ${v.code} – ${SITE_URL}/poukaz/${v.code}`),
    "",
    "Jak s poukazem naložit:",
    "1. Vytiskněte (A5 na šířku) nebo přepošlete obdarovanému.",
    `2. Termíny přednášek: ${SITE_URL}/prednasky`,
    "3. U vstupu ukažte poukaz (QR kód) – vytištěný nebo v mobilu.",
    "",
    `Každý poukaz platí pro 1 osobu ${VOUCHER_VALIDITY_TEXT} a dá se použít jen jednou.`,
    "",
    NO_REPLY_TEXT,
    "",
    "Krásné Vánoce a ať se brzy vidíme!",
    "Lukáš a Pavel, Cyklohomeless",
  ].join("\n");
  const attachments = pdfs.map((f) => ({
    disposition: "attachment" as const,
    filename: `poukaz-${f.code}.pdf`,
    type: "application/pdf",
    content: f.content,
  }));
  return { subject, html, text, attachments };
}

// ---------- odeslání ----------

export type Mail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
};

export async function sendMail(env: CloudflareEnv, mail: Mail): Promise<void> {
  await env.EMAIL.send({
    from: { email: FROM_EMAIL, name: FROM_NAME },
    to: mail.to,
    replyTo: mail.replyTo ?? SELLER.email,
    subject: header(mail.subject),
    html: mail.html,
    text: mail.text,
    ...(mail.attachments?.length ? { attachments: mail.attachments } : {}),
  });
}

export function mailErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const e = err as { code: unknown; message?: unknown };
    return `${String(e.code)}: ${String(e.message ?? "")}`;
  }
  return err instanceof Error ? err.message : String(err);
}

export { ADMIN_NOTIFY_EMAIL };
