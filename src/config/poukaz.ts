/**
 * Vánoční akce – dárkové poukazy na přednášku.
 * Všechno, co se dá měnit (cena, termíny, účet, prodávající), je tady na jednom místě.
 * E-mail pro notifikace je v poukaz.server.ts (nesmí se dostat do JS v prohlížeči).
 */

/** Cena jednoho poukazu v akci (Kč). */
export const VOUCHER_PRICE_CZK = 80;
/** Běžné vstupné na přednášku (Kč) – jen pro porovnání v textech. */
export const REGULAR_PRICE_CZK = 100;

/** Konec vánoční akce: snackbar a blok na webu se po tomto okamžiku přestanou zobrazovat. */
export const CHRISTMAS_PROMO_END = "2026-12-24T23:59:59+01:00";
/** Konec prodeje poukazů (formulář i API). Standardně stejný jako konec akce. */
export const SALES_END = CHRISTMAS_PROMO_END;
/** Poslední den prodeje pro texty, např. „24. 12. 2026“. */
export const SALES_END_TEXT = new Intl.DateTimeFormat("cs-CZ", {
  timeZone: "Europe/Prague",
  day: "numeric",
  month: "numeric",
  year: "numeric",
}).format(new Date(SALES_END));
/** Do kdy objednávku zaplatit, aby poukaz stihl Vánoce (jen text na webu). */
export const CHRISTMAS_DELIVERY_NOTE = "Doručení do Vánoc garantujeme u objednávek zaplacených do 21. 12.";

/** Platnost poukazu – datum (pro výpočty) a text (na poukaz). */
export const VOUCHER_VALID_UNTIL = "2027-12-31";
export const VOUCHER_VALIDITY_TEXT = "na kteroukoli naši přednášku do 31. 12. 2027";

/** Nezaplacená objednávka po tolika dnech propadá. */
export const ORDER_EXPIRY_DAYS = 7;
/** Max. počet poukazů v jedné objednávce. */
export const MAX_VOUCHERS = 10;
/** Max. délka věnování (znaků). */
/**
 * Věnování: běžný text o 150 znacích zabere na poukazu 4 řádky (Barlow 25, šířka 452),
 * verzálky nebo široká písmena 5 řádků – i ty se vejdou nad QR kód (voucherTextLayout).
 */
export const DEDICATION_MAX = 150;
/** Max. délka jména (kupující i obdarovaný). */
export const NAME_MAX = 60;

/** Bankovní účet pro QR platbu. IBAN se při startu ověřuje výpočtem z čísla účtu (lib/poukaz/iban.ts). */
export const BANK_ACCOUNT = {
  prefix: "",
  number: "5057724053",
  bankCode: "0800",
  bankName: "Česká spořitelna",
  iban: "CZ3908000000005057724053",
} as const;

/** Zpráva pro příjemce v QR platbě (bez diakritiky, banky ji jinak komolí). */
export const PAYMENT_MESSAGE = "Poukaz Cyklohomeless";

export const SITE_URL = "https://cyklohomeless.cz";
/** Odesílatel e-mailů – doména musí být zapnutá v Cloudflare Email Sending. */
export const FROM_EMAIL = "poukazy@cyklohomeless.cz";
export const FROM_NAME = "Cyklohomeless";

/** Prodávající (obchodní podmínky, GDPR, patička e-mailů). */
export const SELLER = {
  name: "Lukáš Záruba",
  ico: "30101743",
  address: "Těmice 60, 394 96 Těmice",
  email: "cyklohomeless@gmail.com",
  vatPayer: false,
} as const;

/** Vzorové jméno pro ukázku poukazu. */
export const SAMPLE_RECIPIENT = "Jana Nováková";
export const SAMPLE_DEDICATION = "Užij si přednášku. Veselé Vánoce!";
export const SAMPLE_CODE = "CH-7K3M-Q9";

export function promoActive(now: Date = new Date()): boolean {
  return now.getTime() < new Date(CHRISTMAS_PROMO_END).getTime();
}

export function salesOpen(now: Date = new Date()): boolean {
  return now.getTime() < new Date(SALES_END).getTime();
}

export function formatCzk(n: number): string {
  return `${n.toLocaleString("cs-CZ")} Kč`;
}

/** Číslo účtu ve tvaru pro lidi: 5057724053/0800 */
export function accountDisplay(): string {
  const { prefix, number, bankCode } = BANK_ACCOUNT;
  return `${prefix ? `${prefix}-` : ""}${number}/${bankCode}`;
}
