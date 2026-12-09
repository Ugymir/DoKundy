import { SITE_URL } from "@/config/poukaz";

/**
 * Společné rozložení poukazu pro webovou verzi (components/voucher/Voucher.tsx)
 * a PDF (lib/poukaz/pdf.ts). Jednotky = „body poukazu“ 1050 × 740 (A5 na šířku).
 * Podklad (ilustrace, světýlka, jehličí) je obrázek public/poukaz/podklad-<otisk>.jpg
 * ze skriptu scripts/render-voucher-png.mjs – texty se kreslí přes něj.
 */
export const VOUCHER_W = 1050;
export const VOUCHER_H = 740;

/**
 * Pozice podle grafiky assets/poukaz/predloha.png (změřeno z obrázku, Barlow).
 * Všechna `y` jsou baseline řádku v jednotkách poukazu.
 * Věnování má max. 4 řádky – blok „Vstup na…“ je proto níž než v předloze (pevně na admission.y);
 * kdyby jméno mělo 2 řádky, posune se ještě níž (admission.gap pod posledním řádkem nad ním).
 */
export const L = {
  x: 550,
  right: 1002,
  eyebrow: { y: 104, size: 15, tracking: 3.6 },
  title: { y: 177.5, size: 66 },
  forLabel: { y: 227, size: 14, tracking: 3 },
  name: { y: 278.5, lineGap: 4 },
  dedication: { gap: 40, size: 25, line: 31, maxLines: 4 },
  admission: { y: 458, gap: 46, size: 20, line: 26 },
  validity: { gap: 28.5, size: 18, line: 23 },
  qr: { x: 550, y: 576, size: 130, pad: 9 },
  code: { x: 706, labelY: 604, y: 644, labelSize: 13, size: 38, tracking: 1.5 },
  link: { x: 706, labelY: 673, y: 696, labelSize: 14, size: 17 },
} as const;

/**
 * Vzdálenost první baseline od horní hrany textového bloku v CSS.
 * Barlow i Barlow Condensed: ascent 1,0 em, descent 0,2 em (useTypoMetrics) → obsah 1,2 em.
 */
export function baselineOffset(size: number, lineHeight: number): number {
  return (lineHeight - 1.2 * size) / 2 + size;
}

/** Velikost jména podle délky – stejné pravidlo na webu i v PDF. */
export function nameFontSize(name: string): number {
  const n = name.length;
  if (n <= 16) return 46;
  if (n <= 22) return 40;
  if (n <= 30) return 34;
  return 30;
}

/** Světlý (tiskový) poukaz: tmavé texty na bílé, jméno ve vánoční červené – barvy změřené z předlohy. */
export const VOUCHER_COLORS = {
  ink: "#13232b",
  /** věnování */
  dedication: "#262a2e",
  muted: "#3d4a51",
  /** CYKLOHOMELESS, PRO, KÓD POUKAZU, odkaz */
  primary: "#1d4156",
  accent: "#bc1a26",
  dark: "#13232b",
  paper: "#ffffff",
} as const;

/** Odkaz v QR kódu poukazu – vede na kontrolu poukazu v adminu (u vstupu). */
export function voucherCheckUrl(code: string): string {
  return `${SITE_URL}/admin/poukaz/${code}`;
}
