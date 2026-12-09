import { BANK_ACCOUNT } from "@/config/poukaz";

/** Kontrola českého čísla účtu (předčíslí i číslo) dle vyhlášky ČNB – vážený součet mod 11. */
export function czAccountPartValid(part: string): boolean {
  if (!/^\d*$/.test(part)) return false;
  const weights = [6, 3, 7, 9, 10, 5, 8, 4, 2, 1];
  const digits = part.padStart(10, "0");
  let sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * weights[i];
  return sum % 11 === 0;
}

/** Spočítá IBAN z českého čísla účtu: CZ + kontrolní číslice + kód banky + předčíslí(6) + číslo(10). */
export function czIban(number: string, bankCode: string, prefix = ""): string {
  const bban = bankCode.padStart(4, "0") + prefix.padStart(6, "0") + number.padStart(10, "0");
  // „CZ00“ na konec, písmena jako čísla: C=12, Z=35
  const numeric = `${bban}123500`;
  let rem = 0;
  for (const d of numeric) rem = (rem * 10 + Number(d)) % 97;
  const check = String(98 - rem).padStart(2, "0");
  return `CZ${check}${bban}`;
}

/** Ověří konfiguraci účtu; při chybě vyhodí výjimku (raději nic než QR na špatný účet). */
export function verifiedIban(): string {
  const { prefix, number, bankCode, iban } = BANK_ACCOUNT;
  if (!czAccountPartValid(number) || (prefix && !czAccountPartValid(prefix))) {
    throw new Error("Číslo účtu v config/poukaz.ts neprošlo kontrolou mod 11.");
  }
  const computed = czIban(number, bankCode, prefix);
  if (computed !== iban) {
    throw new Error(`IBAN v config/poukaz.ts (${iban}) nesedí s vypočteným ${computed}.`);
  }
  return computed;
}

/** IBAN po čtveřicích pro zobrazení. */
export function formatIban(iban: string): string {
  return iban.replace(/(.{4})/g, "$1 ").trim();
}
