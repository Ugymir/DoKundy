import { PAYMENT_MESSAGE } from "@/config/poukaz";
import { verifiedIban } from "./iban";

/** Odstraní diakritiku a znaky, které SPAYD nesnese (`*`), a zkrátí na max. délku. */
function spaydText(s: string, max: number): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\*/g, "")
    .replace(/[^\x20-\x7E]/g, "")
    .slice(0, max);
}

/**
 * Řetězec pro QR Platbu (SPAYD 1.0, standard ČBA).
 * Např. SPD*1.0*ACC:CZ3908000000005057724053*AM:160.00*CC:CZK*X-VS:26120347*MSG:Poukaz Cyklohomeless
 */
export function spayd({ amount, vs, message = PAYMENT_MESSAGE }: { amount: number; vs: string; message?: string }): string {
  if (!/^\d{1,10}$/.test(vs)) throw new Error("Neplatný variabilní symbol");
  if (!(amount > 0)) throw new Error("Neplatná částka");
  return [
    "SPD",
    "1.0",
    `ACC:${verifiedIban()}`,
    `AM:${amount.toFixed(2)}`,
    "CC:CZK",
    `X-VS:${vs}`,
    `MSG:${spaydText(message, 60)}`,
  ].join("*");
}
