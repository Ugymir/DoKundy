// Podklad poukazu z hotové grafiky assets/poukaz/predloha.png a náhled pro sdílení:
//   public/poukaz/podklad-<otisk>.jpg  2100 × 1480  – web i PDF (jméno, věnování, kód a QR se kreslí přes něj)
//   public/poukaz/og-<otisk>.png       1200 × 630   – náhled pro sdílení odkazu /poukaz
// Pozice a velikosti textů odpovídají předloze – jsou v src/lib/poukaz/voucherLayout.ts.
//
// Předloha je snímek celého poukazu (malovaná ilustrace vlevo, světýlka a jehličí nahoře).
// Skript z něj vyřízne samotný poukaz bez tmavého okraje, rohy nechá bílé (na webu je skryje zaoblení,
// v PDF vyjde poukaz jako kartička se zaoblenými rohy) a pravou textovou část vybílí – texty jsou živé.
//
// Nová předloha? Ulož ji do assets/poukaz/predloha.png (1184 × 844), uprav případně CROP a voucherLayout.ts a spusť:
//   node scripts/render-voucher-png.mjs   (nebo npm run voucher:art)
// Vyžaduje devDependency @resvg/resvg-js a macOS `sips` (převod na png a jpg).

import { readFileSync, writeFileSync, readdirSync, unlinkSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { Resvg } from "@resvg/resvg-js";
import { C as SITE, rng } from "./voucher-colors.mjs";

const W = 1050; // jednotky poukazu (stejné jako src/lib/poukaz/voucherLayout.ts)
const H = 740;

// Poloha poukazu v předloze (px). Šířka 1130 px = 1050 jednotek; výška oříznutá na přesný poměr 1050 : 740.
const POSTER = { file: "assets/poukaz/predloha.png", w: 1184, h: 844 };
const CROP = { x: 39, y: 19.3, w: 1130 };
const S = CROP.w / W; // px na jednotku
/** Poloměr zaoblení rohů v jednotkách poukazu – stejný používá komponenta Voucher (VOUCHER_RADIUS). */
const RADIUS = 61;

// Oblasti s textem z předlohy, které se vybílí (jednotky poukazu). Světýlka a jehličí zůstávají.
const BLANK = [
  { x: 524, y: 66, w: 452, h: H - 66 }, // celý textový sloupec pod světýlky
  { x: 976, y: 150, w: W - 976, h: H - 150 }, // pravý okraj pod větvičkou (štítek „Ukázka“)
];

const fontFiles = readdirSync("public/fonts")
  .filter((f) => f.endsWith(".ttf"))
  .map((f) => `public/fonts/${f}`);

function render(svg, width) {
  return new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Barlow" },
  })
    .render()
    .asPng();
}

// --- podklad.jpg ---
const tmpPoster = "public/poukaz/_poster.png";
execFileSync("sips", ["-s", "format", "png", POSTER.file, "--out", tmpPoster], { stdio: "ignore" });
const posterPng = readFileSync(tmpPoster);
unlinkSync(tmpPoster);

const podklad = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs><clipPath id="card"><rect x="0.6" y="0.6" width="${W - 1.2}" height="${H - 1.2}" rx="${RADIUS}"/></clipPath></defs>
  <rect width="${W}" height="${H}" fill="#fff"/>
  <g clip-path="url(#card)">
    <image href="data:image/png;base64,${posterPng.toString("base64")}"
      x="${(-CROP.x / S).toFixed(3)}" y="${(-CROP.y / S).toFixed(3)}" width="${(POSTER.w / S).toFixed(3)}" height="${(POSTER.h / S).toFixed(3)}"
      preserveAspectRatio="none"/>
    ${BLANK.map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#fff"/>`).join("\n    ")}
  </g>
</svg>`;

writeFileSync("public/poukaz/_podklad.png", render(podklad, W * 2));
execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "88", "public/poukaz/_podklad.png", "--out", "public/poukaz/podklad.jpg"], {
  stdio: "ignore",
});
const podkladPng = readFileSync("public/poukaz/_podklad.png");
unlinkSync("public/poukaz/_podklad.png");

// --- og.png: ukázkový poukaz + nápis ---
function snow(seed, count, x0, x1) {
  const r = rng(seed);
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = x0 + r() * (x1 - x0);
    const y = 20 + r() * 590;
    const s = 2.5 + r() * 4;
    out += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" d="M0 ${-s} V${s} M${-s * 0.87} ${-s / 2} L${s * 0.87} ${s / 2} M${-s * 0.87} ${s / 2} L${s * 0.87} ${-s / 2}" stroke="${SITE.snow}" stroke-width="${(s / 3.5).toFixed(2)}" stroke-linecap="round" opacity="${(0.25 + r() * 0.4).toFixed(2)}"/>`;
  }
  return out;
}

const T = { ink: "#13232b", ded: "#262a2e", blue: "#1d4156", name: "#bc1a26" };
// stejné pozice jako src/lib/poukaz/voucherLayout.ts (baseline v jednotkách poukazu)
const sampleText = `
  <text x="550" y="104" font-family="Barlow" font-weight="600" font-size="15" letter-spacing="3.6" fill="${T.blue}">CYKLOHOMELESS</text>
  <text x="550" y="177.5" font-family="Barlow Condensed" font-weight="700" font-size="66" fill="${T.ink}">DÁRKOVÝ POUKAZ</text>
  <text x="550" y="227" font-family="Barlow" font-weight="600" font-size="14" letter-spacing="3" fill="${T.blue}">PRO</text>
  <text x="550" y="278.5" font-family="Barlow Condensed" font-weight="700" font-size="46" fill="${T.name}">Jana Nováková</text>
  <text x="550" y="318.5" font-family="Barlow" font-weight="400" font-size="25" fill="${T.ded}">„Užij si přednášku. Veselé Vánoce!“</text>
  <text x="550" y="458" font-family="Barlow" font-weight="600" font-size="20" fill="${T.ink}">Vstup na cestovatelskou přednášku Cyklohomeless</text>
  <text x="550" y="484" font-family="Barlow" font-weight="600" font-size="20" fill="${T.ink}">pro 1 osobu</text>`;
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter>
    <radialGradient id="g" cx="0.3" cy="0.4" r="0.8">
      <stop offset="0" stop-color="${SITE.surface}"/><stop offset="1" stop-color="${SITE.sea}"/>
    </radialGradient>
    <clipPath id="ogCard"><rect width="${W}" height="${H}" rx="${RADIUS}"/></clipPath>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  ${snow(5, 34, 0, 740)}
  ${snow(6, 8, 1090, 1190)}
  <g transform="translate(46 92) rotate(-3.5 330 232)">
    <rect x="14" y="26" width="636" height="446" rx="40" fill="#000" opacity="0.6" filter="url(#blur)"/>
    <svg x="0" y="0" width="660" height="465" viewBox="0 0 ${W} ${H}">
      <g clip-path="url(#ogCard)">
        <image href="data:image/png;base64,${podkladPng.toString("base64")}" width="${W}" height="${H}"/>
        ${sampleText}
      </g>
    </svg>
  </g>
  <text x="780" y="210" font-family="Barlow" font-weight="600" font-size="22" letter-spacing="4" fill="${SITE.accent}">VÁNOČNÍ AKCE</text>
  <text x="780" y="276" font-family="Barlow Condensed" font-weight="700" font-size="64" fill="${SITE.ink}">DARUJTE</text>
  <text x="780" y="336" font-family="Barlow Condensed" font-weight="700" font-size="64" fill="${SITE.ink}">ZÁŽITEK</text>
  <text x="780" y="384" font-family="Barlow" font-weight="500" font-size="24" fill="${SITE.muted}">Poukaz na naši přednášku</text>
  <rect x="780" y="414" width="190" height="64" rx="10" fill="${SITE.accent}"/>
  <text x="875" y="459" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="40" fill="${SITE.accentInk}">80 Kč</text>
  <text x="988" y="459" font-family="Barlow" font-weight="500" font-size="22" fill="${SITE.muted}" text-decoration="line-through">100 Kč</text>
  <text x="780" y="540" font-family="Barlow" font-weight="600" font-size="22" fill="${SITE.primary}">cyklohomeless.cz/poukaz</text>
</svg>`;
writeFileSync("public/poukaz/og.png", render(og, 1200));

// --- verzované názvy: obsah se změní → změní se i URL (Cloudflare a prohlížeče drží obrázky v cache hodiny) ---
for (const f of readdirSync("public/poukaz")) {
  if (/^(podklad|og)-[0-9a-f]{8}\.(jpg|png)$/.test(f)) unlinkSync(`public/poukaz/${f}`);
}
const versioned = {};
for (const [name, ext] of [["podklad", "jpg"], ["og", "png"]]) {
  const file = `public/poukaz/${name}.${ext}`;
  const hash = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 8);
  const out = `${name}-${hash}.${ext}`;
  renameSync(file, `public/poukaz/${out}`);
  versioned[name] = `/poukaz/${out}`;
  console.log(`public/poukaz/${out}  ${(readFileSync(`public/poukaz/${out}`).length / 1024).toFixed(0)} kB`);
}
writeFileSync(
  "src/lib/poukaz/voucherAssets.ts",
  `// Vygenerováno skriptem scripts/render-voucher-png.mjs – neupravovat ručně.
// Názvy obsahují otisk obsahu, takže nová grafika má vždy novou URL (žádná stará verze z cache).
export const VOUCHER_BACKGROUND = "${versioned.podklad}";
export const VOUCHER_OG_IMAGE = "${versioned.og}";
`,
);
