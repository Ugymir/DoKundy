import { DEDICATION_MAX, MAX_VOUCHERS, NAME_MAX, VOUCHER_PRICE_CZK } from "@/config/poukaz";

export type OrderInput = {
  buyerName: string;
  buyerEmail: string;
  /** Jeden poukaz = jedno jméno + vlastní (nepovinné) věnování. */
  recipients: Recipient[];
  consent: boolean;
};

export type Recipient = { name: string; dedication: string };

export type OrderErrors = Partial<Record<"buyerName" | "buyerEmail" | "recipients" | "consent", string>> & {
  recipientItems?: (string | undefined)[];
  dedicationItems?: (string | undefined)[];
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Sjednotí bílé znaky a odstraní řídicí znaky (do e-mailových hlaviček ani PDF nesmí nic podivného). */
export function cleanText(s: unknown, max: number): string {
  if (typeof s !== "string") return "";
  return s
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Převede libovolný vstup (JSON z formuláře) na OrderInput bez validace. */
export function normalizeOrder(raw: unknown): OrderInput {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const recipients = Array.isArray(r.recipients) ? r.recipients.slice(0, MAX_VOUCHERS + 1) : [];
  return {
    buyerName: cleanText(r.buyerName, NAME_MAX + 1),
    buyerEmail: cleanText(r.buyerEmail, 255).toLowerCase(),
    recipients: recipients.map((x) => {
      // Starší klient posílal jen pole jmen a jedno společné věnování.
      if (typeof x === "string") return { name: cleanText(x, NAME_MAX + 1), dedication: cleanText(r.dedication, DEDICATION_MAX + 1) };
      const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
      return { name: cleanText(o.name, NAME_MAX + 1), dedication: cleanText(o.dedication, DEDICATION_MAX + 1) };
    }),
    consent: r.consent === true,
  };
}

export function validateOrder(o: OrderInput): OrderErrors {
  const e: OrderErrors = {};
  if (o.buyerName.length < 2) e.buyerName = "Vyplňte prosím své jméno.";
  else if (o.buyerName.length > NAME_MAX) e.buyerName = `Jméno může mít nejvýš ${NAME_MAX} znaků.`;

  if (!EMAIL_RE.test(o.buyerEmail)) e.buyerEmail = "Zkontrolujte prosím e-mailovou adresu.";

  if (o.recipients.length < 1) e.recipients = "Přidejte alespoň jeden poukaz.";
  else if (o.recipients.length > MAX_VOUCHERS) e.recipients = `Najednou jde objednat nejvýš ${MAX_VOUCHERS} poukazů.`;
  else {
    const items = o.recipients.map(({ name: n }) =>
      n.length < 2 ? "Doplňte jméno obdarovaného." : n.length > NAME_MAX ? `Nejvýš ${NAME_MAX} znaků.` : undefined,
    );
    if (items.some(Boolean)) e.recipientItems = items;
    const ded = o.recipients.map(({ dedication: d }) =>
      d.length > DEDICATION_MAX ? `Věnování může mít nejvýš ${DEDICATION_MAX} znaků.` : undefined,
    );
    if (ded.some(Boolean)) e.dedicationItems = ded;
  }

  if (!o.consent) e.consent = "Pro objednání je potřeba souhlasit s obchodními podmínkami.";
  return e;
}

export function hasErrors(e: OrderErrors): boolean {
  return Object.keys(e).length > 0;
}

export function orderTotal(count: number): number {
  return count * VOUCHER_PRICE_CZK;
}
