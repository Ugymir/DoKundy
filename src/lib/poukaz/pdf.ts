import { VOUCHER_BACKGROUND } from "@/lib/poukaz/voucherAssets";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFFont, PDFPage, PDFString, rgb, setCharacterSpacing, type RGB } from "pdf-lib";
import { SITE_URL } from "@/config/poukaz";
import { qrMatrix, qrSvgPath } from "./qr";
import { L, VOUCHER_COLORS, VOUCHER_H, VOUCHER_W, voucherCheckUrl, voucherTextLayout, type TextBlock } from "./voucherLayout";

/** A5 na šířku v bodech PDF. */
const PAGE_W = 595.28;
const PAGE_H = 419.53;
const K = PAGE_W / VOUCHER_W;

export type VoucherAssets = {
  background: ArrayBuffer; // podklad.jpg
  regular: ArrayBuffer; // Barlow-Regular.ttf
  semibold: ArrayBuffer; // Barlow-SemiBold.ttf
  condensedBold: ArrayBuffer; // BarlowCondensed-Bold.ttf
};

export const VOUCHER_ASSET_PATHS = {
  background: VOUCHER_BACKGROUND,
  regular: "/fonts/Barlow-Regular.ttf",
  semibold: "/fonts/Barlow-SemiBold.ttf",
  condensedBold: "/fonts/BarlowCondensed-Bold.ttf",
} as const;

let cached: Promise<VoucherAssets> | null = null;

/** Načte podklad a fonty (jednou na instanci workeru). */
export function loadVoucherAssets(fetchAsset: (path: string) => Promise<ArrayBuffer>): Promise<VoucherAssets> {
  if (!cached) {
    const entries = Object.entries(VOUCHER_ASSET_PATHS) as [keyof VoucherAssets, string][];
    cached = Promise.all(entries.map(async ([k, p]) => [k, await fetchAsset(p)] as const))
      .then((list) => Object.fromEntries(list) as VoucherAssets)
      .catch((err) => {
        cached = null;
        throw err;
      });
  }
  return cached;
}

function hex(c: string): RGB {
  const n = parseInt(c.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const COL = {
  ink: hex(VOUCHER_COLORS.ink),
  muted: hex(VOUCHER_COLORS.muted),
  dedication: hex(VOUCHER_COLORS.dedication),
  primary: hex(VOUCHER_COLORS.primary),
  accent: hex(VOUCHER_COLORS.accent),
  dark: hex(VOUCHER_COLORS.dark),
  white: rgb(1, 1, 1),
};

/** Text na pozici v jednotkách poukazu (y = účaří, osa dolů). */
function text(
  page: PDFPage,
  s: string,
  { x, y, size, font, color, tracking = 0 }: { x: number; y: number; size: number; font: PDFFont; color: RGB; tracking?: number },
) {
  if (tracking) page.pushOperators(setCharacterSpacing(tracking * K));
  page.drawText(s, { x: x * K, y: (VOUCHER_H - y) * K, size: size * K, font, color });
  if (tracking) page.pushOperators(setCharacterSpacing(0));
}

export type VoucherData = {
  code: string;
  recipient: string;
  dedication?: string;
};

/** PDF s jedním poukazem (A5 na šířku). */
export async function renderVoucherPdf(data: VoucherData, assets: VoucherAssets): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`Dárkový poukaz Cyklohomeless – ${data.recipient}`);
  doc.setAuthor("Cyklohomeless");
  doc.setSubject("Vstup na cestovatelskou přednášku pro 1 osobu");
  doc.setLanguage("cs-CZ");
  doc.setCreator("cyklohomeless.cz");

  const [bg, regular, semibold, cond] = await Promise.all([
    doc.embedJpg(assets.background),
    doc.embedFont(assets.regular, { subset: true }),
    doc.embedFont(assets.semibold, { subset: true }),
    doc.embedFont(assets.condensedBold, { subset: true }),
  ]);

  const page = doc.addPage([PAGE_W, PAGE_H]);
  page.drawImage(bg, { x: 0, y: 0, width: PAGE_W, height: PAGE_H });

  text(page, "CYKLOHOMELESS", { x: L.x, y: L.eyebrow.y, size: L.eyebrow.size, font: semibold, color: COL.primary, tracking: L.eyebrow.tracking });
  text(page, "DÁRKOVÝ POUKAZ", { x: L.x, y: L.title.y, size: L.title.size, font: cond, color: COL.ink });
  text(page, "PRO", { x: L.x, y: L.forLabel.y, size: L.forLabel.size, font: semibold, color: COL.primary, tracking: L.forLabel.tracking });

  // jméno, věnování, „Vstup na…“ a platnost – řádky a pozice ze společného rozložení (stejně jako web)
  const t = voucherTextLayout(data.recipient, data.dedication);
  const draw = (block: TextBlock | null, font: PDFFont, color: RGB) =>
    block?.lines.forEach((ln, i) => text(page, ln, { x: L.x, y: block.baselines[i], size: block.size, font, color }));
  draw(t.name, cond, COL.accent);
  draw(t.dedication, regular, COL.dedication);
  draw(t.admission, semibold, COL.ink);
  draw(t.validity, regular, COL.ink);

  // QR na bílém čtverci (kontrola u vstupu)
  const q = L.qr;
  page.drawRectangle({
    x: q.x * K,
    y: (VOUCHER_H - q.y - q.size) * K,
    width: q.size * K,
    height: q.size * K,
    color: COL.white,
  });
  const m = qrMatrix(voucherCheckUrl(data.code), "M");
  const inner = q.size - q.pad * 2;
  page.drawSvgPath(qrSvgPath(m), {
    x: (q.x + q.pad) * K,
    y: (VOUCHER_H - q.y - q.pad) * K,
    scale: (inner / m.length) * K,
    color: COL.dark,
  });

  const c = L.code;
  text(page, "KÓD POUKAZU", { x: c.x, y: c.labelY, size: c.labelSize, font: semibold, color: COL.primary, tracking: 2.4 });
  text(page, data.code, { x: c.x, y: c.y, size: c.size, font: cond, color: COL.ink, tracking: c.tracking });

  const l = L.link;
  text(page, "Termíny přednášek", { x: l.x, y: l.labelY, size: l.labelSize, font: regular, color: COL.muted });
  text(page, "cyklohomeless.cz/prednasky", { x: l.x, y: l.y, size: l.size, font: semibold, color: COL.primary });
  const linkW = semibold.widthOfTextAtSize("cyklohomeless.cz/prednasky", l.size);
  // klikací odkaz v PDF
  const annot = doc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [l.x * K, (VOUCHER_H - l.y - 5) * K, (l.x + linkW) * K, (VOUCHER_H - l.y + l.size) * K],
    Border: [0, 0, 0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(`${SITE_URL}/prednasky`) },
  });
  page.node.addAnnot(doc.context.register(annot));

  return doc.save();
}
