import { SITE_URL } from "@/config/poukaz";

/**
 * Společné rozložení poukazu pro webovou verzi (components/voucher/Voucher.tsx)
 * a PDF (lib/poukaz/pdf.ts). Jednotky = „body poukazu“ 1050 × 740 (A5 na šířku).
 * Podklad (ilustrace, světýlka, jehličí) je obrázek public/poukaz/podklad.jpg
 * ze skriptu scripts/render-voucher-png.mjs – texty se kreslí přes něj.
 */
export const VOUCHER_W = 1050;
export const VOUCHER_H = 740;

export const L = {
  x: 552,
  right: 1004,
  eyebrow: { y: 104, size: 15, tracking: 3.6 },
  title: { y: 172, size: 66 },
  forLabel: { y: 218, size: 14, tracking: 3 },
  name: { y: 266, lineGap: 4 },
  dedication: { gap: 34, size: 18, line: 25, maxLines: 3 },
  admission: { gap: 34, size: 20, line: 26 },
  validity: { gap: 8, size: 15, line: 21 },
  qr: { x: 552, y: 576, size: 130, pad: 9 },
  code: { x: 708, labelY: 604, y: 644, labelSize: 13, size: 38, tracking: 1.5 },
  link: { x: 708, labelY: 680, y: 702, labelSize: 14, size: 17 },
} as const;

/** Velikost jména podle délky – stejné pravidlo na webu i v PDF. */
export function nameFontSize(name: string): number {
  const n = name.length;
  if (n <= 16) return 46;
  if (n <= 22) return 40;
  if (n <= 30) return 34;
  return 30;
}

/** Světlý (tiskový) poukaz: tmavé texty na bílé, jméno ve vánoční červené. */
export const VOUCHER_COLORS = {
  ink: "#13232b",
  muted: "#55666e",
  primary: "#1f7c84",
  accent: "#c4322c",
  dark: "#13232b",
  paper: "#ffffff",
} as const;

/** Odkaz v QR kódu poukazu – vede na kontrolu poukazu v adminu (u vstupu). */
export function voucherCheckUrl(code: string): string {
  return `${SITE_URL}/admin/poukaz/${code}`;
}
