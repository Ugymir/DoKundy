// Vygeneruje src/lib/poukaz/fontMetrics.ts – šířky znaků fontů Barlow (v tisícinách em),
// aby web i PDF zalamovaly jméno a věnování na poukazu stejně (bez načítání fontu v prohlížeči).
//   node scripts/gen-font-metrics.mjs
import { readFileSync, writeFileSync } from "node:fs";
import fontkit from "@pdf-lib/fontkit";

const FONTS = {
  regular: "public/fonts/Barlow-Regular.ttf",
  semibold: "public/fonts/Barlow-SemiBold.ttf",
  cond: "public/fonts/BarlowCondensed-Bold.ttf",
};

let chars = "";
for (let c = 32; c < 127; c++) chars += String.fromCharCode(c);
chars +=
  "áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽäöüßÄÖÜĺľŕôÔĽĹŔąćęłńśźżĄĆĘŁŃŚŹŻőűŐŰàâçèêëîïùûÀÂÇÈÊËÎÏÙÛñÑ" +
  "„“”‚‘’«»–—…•·°×€§©®™¡¿♥";

const out = {};
for (const [key, file] of Object.entries(FONTS)) {
  const font = fontkit.create(readFileSync(file));
  const scale = 1000 / font.unitsPerEm;
  const widths = {};
  let sum = 0;
  let n = 0;
  for (const ch of chars) {
    const g = font.glyphForCodePoint(ch.codePointAt(0));
    if (!g || g.id === 0) continue;
    widths[ch] = Math.round(g.advanceWidth * scale);
    if (/[a-zá-ž ]/i.test(ch)) {
      sum += widths[ch];
      n++;
    }
  }
  out[key] = { widths, fallback: Math.round((sum / n) * 1.15) };
}

const body = Object.entries(out)
  .map(([k, v]) => `  ${k}: { fallback: ${v.fallback}, widths: ${JSON.stringify(v.widths)} },`)
  .join("\n");
writeFileSync(
  "src/lib/poukaz/fontMetrics.ts",
  `// Vygenerováno skriptem scripts/gen-font-metrics.mjs – neupravovat ručně.
// Šířky znaků (tisíciny em) fontů Barlow pro zalamování textů na poukazu.
export type FontKey = "regular" | "semibold" | "cond";
export const FONT_METRICS: Record<FontKey, { fallback: number; widths: Record<string, number> }> = {
${body}
};
`,
);
console.log("src/lib/poukaz/fontMetrics.ts", Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Object.keys(v.widths).length])));
