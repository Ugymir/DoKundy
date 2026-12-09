import { SITE_URL, VOUCHER_VALIDITY_TEXT } from "@/config/poukaz";
import { FONT_METRICS, type FontKey } from "./fontMetrics";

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
 * Věnování má běžně až 4 řádky – blok „Vstup na…“ je proto o kousek níž než v předloze (admission.y).
 * Delší věnování (5. řádek) ho posune níž; když by se texty nevešly nad QR (dlouhé jméno na 2 řádky),
 * věnování se zmenší. Konkrétní řádky spočítá voucherTextLayout() – stejně pro web i PDF.
 */
export const L = {
  x: 550,
  right: 1002,
  eyebrow: { y: 104, size: 15, tracking: 3.6 },
  title: { y: 177.5, size: 66 },
  forLabel: { y: 227, size: 14, tracking: 3 },
  name: { y: 278.5, lineGap: 4 },
  dedication: { gap: 40, size: 25, line: 31 },
  admission: { y: 458, gap: 46, size: 20, line: 26 },
  /** nejnižší baseline platnosti – pod ní už je QR kód */
  validityMaxY: 562,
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

/** Šířka textu v jednotkách poukazu (bez kerningu – stejně na webu i v PDF). */
export function textWidth(text: string, font: FontKey, size: number): number {
  const m = FONT_METRICS[font];
  let w = 0;
  for (const ch of text) w += m.widths[ch] ?? m.fallback;
  return (w / 1000) * size;
}

/** Zalomí text po slovech; slovo širší než řádek se rozdělí po znacích. */
export function wrapText(text: string, font: FontKey, size: number, maxWidth: number): string[] {
  const words = text
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((w) => {
      if (textWidth(w, font, size) <= maxWidth) return [w];
      const parts: string[] = [];
      let part = "";
      for (const ch of w) {
        if (part && textWidth(part + ch, font, size) > maxWidth) {
          parts.push(part);
          part = ch;
        } else part += ch;
      }
      return part ? [...parts, part] : parts;
    });
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (!line || textWidth(next, font, size) <= maxWidth) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Nejvýš `max` řádků; poslední zkrácený řádek končí „…“. */
function clampLines(lines: string[], max: number, font: FontKey, size: number, maxWidth: number): string[] {
  if (lines.length <= max) return lines;
  const out = lines.slice(0, max);
  let last = out[max - 1];
  while (last && textWidth(`${last}…`, font, size) > maxWidth) last = last.slice(0, -1);
  out[max - 1] = `${last.trimEnd()}…`;
  return out;
}

export type TextBlock = { size: number; lines: string[]; baselines: number[] };
export type VoucherTextLayout = {
  name: TextBlock;
  dedication: TextBlock | null;
  admission: TextBlock;
  validity: TextBlock;
};

/** Velikosti věnování od největší; menší se použije, jen když by se texty nevešly nad QR (dlouhé jméno na 2 řádky). */
const DEDICATION_STEPS = [
  { size: 25, line: 31 },
  { size: 23, line: 28.5 },
  { size: 21, line: 26 },
  { size: 19, line: 23.5 },
] as const;

const ADMISSION_TEXT = "Vstup na cestovatelskou přednášku Cyklohomeless pro 1 osobu";

/**
 * Řádky a baseline jména, věnování, „Vstup na…“ a platnosti – jediný zdroj pro web i PDF,
 * takže se poukaz v obou podobách zalomí stejně a texty nikdy nepřekryjí QR kód.
 */
export function voucherTextLayout(recipient: string, dedicationText?: string): VoucherTextLayout {
  const maxW = L.right - L.x;
  const nameSize = nameFontSize(recipient);
  const nameLines = clampLines(wrapText(recipient, "cond", nameSize, maxW), 2, "cond", nameSize, maxW);
  const name: TextBlock = {
    size: nameSize,
    lines: nameLines,
    baselines: nameLines.map((_, i) => L.name.y + i * (nameSize + L.name.lineGap)),
  };
  const nameLast = name.baselines[name.baselines.length - 1];
  const admissionLines = wrapText(ADMISSION_TEXT, "semibold", L.admission.size, maxW);
  const validityLines = wrapText(`Platnost: ${VOUCHER_VALIDITY_TEXT}`, "regular", L.validity.size, maxW);

  const place = (dedication: TextBlock | null): VoucherTextLayout => {
    const above = dedication ? dedication.baselines[dedication.baselines.length - 1] : nameLast;
    const aY = Math.max(L.admission.y, above + L.admission.gap);
    const admission: TextBlock = { size: L.admission.size, lines: admissionLines, baselines: admissionLines.map((_, i) => aY + i * L.admission.line) };
    const vY = admission.baselines[admission.baselines.length - 1] + L.validity.gap;
    const validity: TextBlock = { size: L.validity.size, lines: validityLines, baselines: validityLines.map((_, i) => vY + i * L.validity.line) };
    return { name, dedication, admission, validity };
  };
  const fits = (l: VoucherTextLayout) => l.validity.baselines[l.validity.baselines.length - 1] <= L.validityMaxY;

  const text = dedicationText?.trim();
  if (!text) return place(null);

  const quoted = `„${text}“`;
  let result: VoucherTextLayout | null = null;
  for (const step of DEDICATION_STEPS) {
    const all = wrapText(quoted, "regular", step.size, maxW);
    const gap = L.dedication.gap - (L.dedication.size - step.size);
    // nejvíc řádků, které se ještě vejdou nad QR kód
    for (let max = all.length; max >= 1; max--) {
      const lines = clampLines(all, max, "regular", step.size, maxW);
      const layout = place({ size: step.size, lines, baselines: lines.map((_, i) => nameLast + gap + i * step.line) });
      if (fits(layout)) {
        if (lines.length === all.length) return layout; // celé věnování se vešlo
        result = layout; // zkrácená verze – zkusí se ještě menší písmo
        break;
      }
    }
  }
  return result ?? place(null);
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
