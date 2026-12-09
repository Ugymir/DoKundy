/** Bez 0/O, 1/I/L a U, ať se kód dá bez chyby přečíst z papíru i nadiktovat. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

function randomInts(n: number, max: number): number[] {
  // zamítací vzorkování – bez zkreslení modulem
  const out: number[] = [];
  const limit = 256 - (256 % max);
  while (out.length < n) {
    const buf = crypto.getRandomValues(new Uint8Array(n * 2));
    for (const b of buf) {
      if (b < limit) out.push(b % max);
      if (out.length === n) break;
    }
  }
  return out;
}

/** Kód poukazu ve tvaru CH-7K3M-Q9 (~ 30^6 ≈ 729 mil. kombinací). */
export function voucherCode(): string {
  const c = randomInts(6, ALPHABET.length).map((i) => ALPHABET[i]);
  return `CH-${c.slice(0, 4).join("")}-${c.slice(4).join("")}`;
}

/** Normalizace kódu z ručního zadání: malá písmena, mezery, chybějící pomlčky. */
export function normalizeVoucherCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const body = raw.startsWith("CH") ? raw.slice(2) : raw;
  if (body.length !== 6) return null;
  for (const ch of body) if (!ALPHABET.includes(ch)) return null;
  return `CH-${body.slice(0, 4)}-${body.slice(4)}`;
}

/** Variabilní symbol: RRMM + 4 náhodné číslice, např. 26120347 (8 číslic). */
export function variableSymbol(now: Date = new Date()): string {
  const prague = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Prague",
    year: "2-digit",
    month: "2-digit",
  }).formatToParts(now);
  const yy = prague.find((p) => p.type === "year")!.value;
  const mm = prague.find((p) => p.type === "month")!.value;
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
  return `${yy}${mm}${String(n).padStart(4, "0")}`;
}

/** Neodhadnutelný token pro odkaz na stránku s platebními údaji. */
export function publicToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
