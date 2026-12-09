// Složí podklad poukazu (ilustrace + vánoční dekorace) a vyrenderuje:
//   public/poukaz/podklad.jpg  2100 × 1480  – web i PDF (texty se kreslí přes něj)
//   public/poukaz/og.png       1200 × 630   – náhled pro sdílení odkazu /poukaz
//
// Spuštění: node scripts/render-voucher-png.mjs   (nebo npm run voucher:art)
// Vyžaduje devDependency @resvg/resvg-js; JPG převádí macOS `sips`.

import { readFileSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { Resvg } from "@resvg/resvg-js";
import { C as SITE, rng } from "./voucher-colors.mjs";

// Poukaz je světlý (bílý papír) – barvy dekorací pro bílý podklad, OG obrázek zůstává v barvách webu.
const C = {
  ...SITE,
  paper: "#ffffff",
  wire: "#3b4a52",
  cap: "#8a979d",
  perf: "#c5d3d9",
  flake: "#c3d8e0",
  snow: "#e3edf1",
  ink: "#13232b",
  muted: "#55666e",
  name: "#c4322c",
  teal: "#1f7c84",
  red: "#d23a35",
  zadar: "#e0704f",
  innsbruck: "#3fa7b4",
  benatky: "#4fae6f",
  pine: "#3f8a63",
  pineDark: "#2c6a4b",
  wood: "#6e5038",
};

const W = 1050;
const H = 740;
const PANEL = 500; // šířka ilustrace vlevo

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

// ---------- světýlka ----------
function garland() {
  const colors = [C.accent, C.zadar, C.benatky, C.innsbruck, C.red];
  const hooks = [-30, 200, 430, 660, 880, 1080];
  let wires = "";
  let bulbs = "";
  let k = 0;
  for (let i = 0; i < hooks.length - 1; i++) {
    const x0 = hooks[i];
    const x1 = hooks[i + 1];
    const y0 = 12;
    const cy = 66; // řídicí bod → průvěs ~ 39
    wires += `<path d="M${x0} ${y0} Q${(x0 + x1) / 2} ${cy} ${x1} ${y0}" fill="none" stroke="${C.wire}" stroke-width="2.2"/>`;
    for (let t = 0.12; t < 0.95; t += 0.19) {
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t ** 2 * x1;
      const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t ** 2 * y0;
      const col = colors[k++ % colors.length];
      const tilt = (t - 0.5) * 40;
      bulbs += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt.toFixed(0)})">
        <circle cx="0" cy="12" r="13" fill="${col}" opacity="0.3" filter="url(#bulbGlow)"/>
        <rect x="-3.2" y="-1" width="6.4" height="5.5" rx="1" fill="${C.cap}"/>
        <path d="M-4.6 5 C-6.5 11 -4 18 0 18.5 C4 18 6.5 11 4.6 5 Z" fill="${col}"/>
        <ellipse cx="-1.6" cy="10" rx="1.2" ry="3" fill="#fff" opacity="0.55"/>
      </g>`;
    }
  }
  return wires + bulbs;
}

// ---------- větvička jehličí v pravém horním rohu ----------
function pineBranch() {
  const r = rng(42);
  const stems = [
    // [x0,y0, cx,cy, x1,y1]
    [1070, -6, 1010, 8, 950, 26],
    [1062, 10, 1040, 50, 1030, 92],
    [1060, 2, 1000, 40, 985, 64],
  ];
  let out = "";
  for (const [x0, y0, cx, cy, x1, y1] of stems) {
    out += `<path d="M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}" fill="none" stroke="${C.wood}" stroke-width="3.5" stroke-linecap="round"/>`;
    for (let t = 0.05; t <= 1; t += 0.045) {
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1;
      const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t ** 2 * y1;
      const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
      const dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy);
      const ang = Math.atan2(dy, dx);
      const len = 20 * (1 - t * 0.45);
      for (const side of [-1, 1]) {
        const a = ang + side * (0.95 + r() * 0.25);
        const col = r() > 0.5 ? C.pine : C.pineDark;
        out += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len).toFixed(1)}" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/>`;
      }
    }
  }
  const bauble = (x, y, rad, col, string) => `
    <path d="M${x} ${y - string} L${x} ${y - rad}" stroke="${C.cap}" stroke-width="1.2"/>
    <rect x="${x - 3.5}" y="${y - rad - 4}" width="7" height="5" rx="1" fill="${C.cap}"/>
    <circle cx="${x}" cy="${y}" r="${rad}" fill="${col}"/>
    <circle cx="${x - rad * 0.35}" cy="${y - rad * 0.35}" r="${rad * 0.28}" fill="#fff" opacity="0.5"/>`;
  out += bauble(1004, 92, 11, C.red, 46);
  out += bauble(1040, 128, 9, C.accent, 36);
  // sníh na větvičce
  out += `<path d="M958 22 q10 -7 22 -4 q8 -6 18 -3 q-14 6 -40 7 z" fill="${C.snow}" stroke="${C.perf}" stroke-width="1"/>`;
  return out;
}

function snow(seed, count, x0, x1) {
  const r = rng(seed);
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = x0 + r() * (x1 - x0);
    const y = 60 + r() * (H - 70);
    const s = 2.5 + r() * 4;
    out += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" d="M0 ${-s} V${s} M${-s * 0.87} ${-s / 2} L${s * 0.87} ${s / 2} M${-s * 0.87} ${s / 2} L${s * 0.87} ${-s / 2}" stroke="${C.flake}" stroke-width="${(s / 3.5).toFixed(2)}" stroke-linecap="round" opacity="${(0.5 + r() * 0.4).toFixed(2)}"/>`;
  }
  return out;
}

const illustration = readFileSync("public/poukaz/ilustrace.svg", "utf8")
  .replace(/<\?xml[^>]*>/, "")
  .replace(/<svg\b([^>]*)>/, (_m, attrs) => {
    const cleaned = attrs.replace(/\s(width|height|x|y)="[^"]*"/g, "");
    return `<svg${cleaned} x="0" y="0" width="${PANEL}" height="${H}" preserveAspectRatio="xMidYMid slice">`;
  });

const podklad = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <filter id="bulbGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="${C.paper}"/>
  ${illustration}
  <!-- perforace jako u vstupenky -->
  <path d="M${PANEL + 14} 74 L${PANEL + 14} ${H - 24}" stroke="${C.perf}" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/>
  ${pineBranch()}
  ${garland()}
</svg>`;

// --- podklad.jpg ---
writeFileSync("public/poukaz/_podklad.png", render(podklad, W * 2));
execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "86", "public/poukaz/_podklad.png", "--out", "public/poukaz/podklad.jpg"], {
  stdio: "ignore",
});
const podkladPng = readFileSync("public/poukaz/_podklad.png");
unlinkSync("public/poukaz/_podklad.png");

// --- og.png: ukázkový poukaz + nápis ---
const sampleText = `
  <text x="552" y="104" font-family="Barlow" font-weight="600" font-size="15" letter-spacing="3.6" fill="${C.teal}">CYKLOHOMELESS</text>
  <text x="552" y="172" font-family="Barlow Condensed" font-weight="700" font-size="66" fill="${C.ink}">DÁRKOVÝ POUKAZ</text>
  <text x="552" y="218" font-family="Barlow" font-weight="600" font-size="14" letter-spacing="3" fill="${C.muted}">PRO</text>
  <text x="552" y="266" font-family="Barlow Condensed" font-weight="700" font-size="46" fill="${C.name}">Jana Nováková</text>
  <text x="552" y="436" font-family="Barlow" font-weight="600" font-size="20" fill="${C.ink}">Vstup na cestovatelskou přednášku</text>
  <text x="552" y="462" font-family="Barlow" font-weight="600" font-size="20" fill="${C.ink}">Cyklohomeless pro 1 osobu</text>`;
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter>
    <radialGradient id="g" cx="0.3" cy="0.4" r="0.8">
      <stop offset="0" stop-color="${SITE.surface}"/><stop offset="1" stop-color="${SITE.sea}"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  ${snow(5, 34, 0, 740)}
  ${snow(6, 8, 1090, 1190)}
  <g transform="translate(46 92) rotate(-3.5 330 232)">
    <rect x="10" y="26" width="640" height="450" rx="12" fill="#000" opacity="0.6" filter="url(#blur)"/>
    <svg x="0" y="0" width="660" height="465" viewBox="0 0 ${W} ${H}">
      <image href="data:image/png;base64,${podkladPng.toString("base64")}" width="${W}" height="${H}"/>
      ${sampleText}
      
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

for (const f of ["podklad.jpg", "og.png"]) {
  console.log(`public/poukaz/${f}  ${(readFileSync(`public/poukaz/${f}`).length / 1024).toFixed(0)} kB`);
}
