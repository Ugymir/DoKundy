// Ilustrace na dárkový poukaz: my dva (Lukáš a Pavel) v kreslené verzi,
// zepředu, s vánočními čepicemi – jeden v pleteném svetru, druhý v cyklodresu s palcem nahoru.
//
// Výstup: public/poukaz/ilustrace.svg (500 × 740, levá část poukazu, světlý podklad).
// Chceš vlastní ilustraci (např. od kreslíře)? Nahraď ilustrace.svg (stejný poměr 500:740)
// a spusť jen: node scripts/render-voucher-png.mjs
//
// Spuštění: node scripts/generate-voucher-art.mjs   (nebo npm run voucher:art – vygeneruje i podklad)

import { writeFileSync, mkdirSync } from "node:fs";
import { rng } from "./voucher-colors.mjs";

const W = 500;
const H = 740;

// Světlá „papírová“ paleta poukazu
const P = {
  paper: "#ffffff",
  ice: "#e9f3f6",
  iceDeep: "#d6e8ee",
  snowShade: "#dbe7ec",
  flake: "#b9d3dc",
  eye: "#4a3226",
  skin: "#f3c9a6",
  skinShade: "#e3aa84",
  blush: "#f2967f",
  mouth: "#a8343a",
  tongue: "#e46f6c",
  hatRed: "#d23a35",
  hatRedDark: "#a92a2a",
  fur: "#ffffff",
  furShade: "#dfe8ec",
  hairBrown: "#6a4429",
  hairBrownDark: "#4c2f1c",
  hairBlond: "#d8ac5f",
  hairBlondDark: "#b4863e",
  teal: "#2f8f96",
  tealDark: "#246f75",
  jersey: "#c6d93f",
  jerseyDark: "#6f9a7e",
  scarf: "#d23a35",
  pine: "#3f8a63",
  pineDark: "#367858",
  wood: "#7b5a3c",
  gold: "#f1c24a",
};

// Obrysy nejsou černé: každý tvar má obrys v tmavším odstínu vlastní barvy.
function shade(hex, k = 0.72) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
const line = (color, w = 2.6) => `stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const paint = (fill, k) => `fill="${fill}" ${line(fill === P.fur ? P.furShade : shade(fill, k))}`;

// ---------- Santa čepice (lokální souřadnice: střed hlavy 0,0; dir = 1 špička doprava, -1 doleva) ----------
function hat(dir) {
  return `<g transform="scale(${dir} 1)">
    <path d="M-74 -60 C-76 -128 -40 -176 16 -180 C64 -183 104 -150 122 -96
             C126 -84 116 -78 108 -86 C94 -116 76 -128 64 -126 C70 -104 74 -84 76 -60 Z"
          ${paint(P.hatRed)}/>
    <path d="M-40 -150 C-18 -168 20 -172 44 -160 C20 -160 -8 -152 -30 -132 Z" fill="#fff" opacity="0.18"/>
    <path d="M62 -118 C66 -98 70 -80 72 -62 L58 -62 C58 -82 58 -100 62 -118 Z" fill="${P.hatRedDark}" opacity="0.55"/>
    <circle cx="118" cy="-82" r="20" ${paint(P.fur)}/>
    <circle cx="112" cy="-88" r="6" fill="${P.furShade}"/>
    <rect x="-88" y="-76" width="176" height="38" rx="19" ${paint(P.fur)}/>
    <path d="M-70 -46 h140" stroke="${P.furShade}" stroke-width="6" stroke-linecap="round"/>
  </g>`;
}

// ---------- obličej ----------
function face({ hair, hairDark, fringe, grin }) {
  const eye = (x) => `
    <ellipse cx="${x}" cy="4" rx="7" ry="9" fill="${P.eye}"/>
    <circle cx="${x - 2.4}" cy="0" r="2.6" fill="#fff"/>`;
  // úsměv: grin = široký se zuby, jinak zavřený
  const mouth = grin
    ? `<path d="M-30 34 C-22 66 22 66 30 34 Q0 42 -30 34 Z" ${paint(P.mouth)}/>
       <path d="M-25 37 Q0 44 25 37 L23 44 Q0 50 -23 44 Z" fill="#fff"/>
       <ellipse cx="2" cy="55" rx="12" ry="5.5" fill="${P.tongue}"/>`
    : `<path d="M-24 36 C-14 54 14 54 24 36" fill="none" ${line(P.mouth, 4)}/>`;
  return `
    <!-- uši -->
    <ellipse cx="-67" cy="10" rx="14" ry="19" ${paint(P.skin)}/>
    <ellipse cx="67" cy="10" rx="14" ry="19" ${paint(P.skin)}/>
    <path d="M-69 2 q-6 8 0 16" fill="none" stroke="${P.skinShade}" stroke-width="3" stroke-linecap="round"/>
    <path d="M69 2 q6 8 0 16" fill="none" stroke="${P.skinShade}" stroke-width="3" stroke-linecap="round"/>
    <!-- krk -->
    <path d="M-22 62 L-22 104 L22 104 L22 62 Z" ${paint(P.skinShade)}/>
    <!-- hlava -->
    <path d="M-66 -30 C-70 30 -46 80 0 82 C46 80 70 30 66 -30 C60 -62 -60 -62 -66 -30 Z" ${paint(P.skin)}/>
    <!-- vlasy pod čepicí -->
    <path d="${fringe}" ${paint(hair)}/>
    <path d="M-66 -34 C-72 -10 -70 4 -64 16 L-58 -20 Z" fill="${hair}"/>
    <path d="M66 -34 C72 -10 70 4 64 16 L58 -20 Z" fill="${hair}"/>
    <!-- obočí -->
    <path d="M-38 -16 Q-26 -26 -13 -17" fill="none" stroke="${hairDark}" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M13 -17 Q26 -26 38 -16" fill="none" stroke="${hairDark}" stroke-width="5.5" stroke-linecap="round"/>
    ${eye(-25)}${eye(25)}
    <!-- nos -->
    <path d="M-3 10 Q-8 24 2 26 Q8 26 9 21" fill="none" stroke="${P.skinShade}" stroke-width="4" stroke-linecap="round"/>
    <!-- tváře -->
    <circle cx="-42" cy="28" r="11" fill="${P.blush}" opacity="0.45"/>
    <circle cx="42" cy="28" r="11" fill="${P.blush}" opacity="0.45"/>
    ${mouth}`;
}

// ---------- postava 1: pletený svetr, hnědé vlasy, brýle na čepici ----------
function personSweater() {
  const body = "M-128 330 C-130 200 -104 132 -40 112 Q0 132 40 112 C104 132 130 200 128 330 Z";
  const flakes = [-96, -48, 0, 48, 96]
    .map(
      (x) => `<g transform="translate(${x} 216)" stroke="#fff" stroke-width="3" stroke-linecap="round">
        <path d="M0 -10 V10 M-9 -5 L9 5 M-9 5 L9 -5"/></g>`,
    )
    .join("");
  const zig = Array.from({ length: 14 }, (_, i) => `${i === 0 ? "M" : "L"}${-140 + i * 20} ${i % 2 ? 252 : 262}`).join(" ");
  const zig2 = Array.from({ length: 14 }, (_, i) => `${i === 0 ? "M" : "L"}${-140 + i * 20} ${i % 2 ? 180 : 170}`).join(" ");
  return `
    <defs><clipPath id="sweaterClip"><path d="${body}"/></clipPath></defs>
    <path d="${body}" ${paint(P.teal)}/>
    <g clip-path="url(#sweaterClip)">
      <rect x="-140" y="194" width="280" height="44" fill="${P.hatRed}"/>
      ${flakes}
      <path d="${zig}" fill="none" stroke="#fff" stroke-width="4"/>
      <path d="${zig2}" fill="none" stroke="#fff" stroke-width="4"/>
      <path d="M-84 290 V340 M84 290 V340" stroke="${P.tealDark}" stroke-width="5"/>
    </g>
    <path d="${body}" fill="none" ${line(P.tealDark)}/>
    <!-- límec -->
    <path d="M-42 110 Q0 140 42 110 Q0 124 -42 110 Z" ${paint(P.tealDark)}/>
    ${face({
      hair: P.hairBrown,
      hairDark: P.hairBrownDark,
      fringe: "M-64 -42 C-50 -60 50 -60 64 -42 L60 -30 L44 -40 L30 -26 L14 -40 L-2 -26 L-18 -40 L-34 -28 L-48 -40 L-62 -28 Z",
      grin: true,
    })}
    ${hat(-1)}
    <!-- sportovní brýle vytažené na čepici -->
    <g transform="translate(0 -88) rotate(-3)">
      <path d="M-58 0 C-58 -16 -6 -18 -4 -2 C-4 12 -56 14 -58 0 Z" ${paint("#3fb4c9")}/>
      <path d="M58 0 C58 -16 6 -18 4 -2 C4 12 56 14 58 0 Z" ${paint("#7fd26a")}/>
      <path d="M-4 -2 Q0 -6 4 -2" fill="none" ${line("#5a8f9a")}/>
      <path d="M-46 -6 l14 -4" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
      <path d="M18 -8 l14 -2" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    </g>`;
}

// ---------- postava 2: cyklodres, světlé vlasy, šála, palec nahoru ----------
function personJersey() {
  const body = "M-122 330 C-124 204 -100 136 -38 116 Q0 134 38 116 C100 136 124 204 122 330 Z";
  return `
    <defs><clipPath id="jerseyClip"><path d="${body}"/></clipPath></defs>
    <path d="${body}" ${paint(P.jersey)}/>
    <g clip-path="url(#jerseyClip)">
      <path d="M-130 250 Q-60 230 0 262 Q60 230 130 250 V340 H-130 Z" fill="${P.jerseyDark}"/>
      <path d="M-130 150 L-92 150 L-80 340 L-130 340 Z" fill="${P.jerseyDark}" opacity="0.9"/>
      <path d="M130 150 L92 150 L80 340 L130 340 Z" fill="${P.jerseyDark}" opacity="0.9"/>
      <path d="M0 128 V340" stroke="${P.jerseyDark}" stroke-width="2.5"/>
      <rect x="-6" y="150" width="12" height="18" rx="3" fill="#e4e9eb" stroke="#a9b4b8" stroke-width="2"/>
    </g>
    <path d="${body}" fill="none" ${line(shade(P.jersey, 0.7))}/>
    <!-- šála -->
    <path d="M-48 104 Q0 132 48 104 L52 126 Q0 156 -52 126 Z" ${paint(P.scarf)}/>
    <path d="M18 132 L40 132 L46 214 L22 218 Z" ${paint(P.scarf)}/>
    <path d="M24 204 l20 -2 M25 190 l19 -2" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M-34 118 Q-10 134 14 124" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>
    ${face({
      hair: P.hairBlond,
      hairDark: P.hairBlondDark,
      fringe: "M-64 -42 C-50 -62 50 -62 64 -42 L62 -26 C48 -36 34 -40 18 -34 C4 -42 -10 -40 -22 -32 C-34 -40 -50 -38 -64 -26 Z",
      grin: false,
    })}
    ${hat(1)}`;
}

// palec nahoru (kreslí se nakonec, je před tělem)
function thumbsUp() {
  return `<g transform="translate(6 -78)">
    <path d="M118 420 C112 320 104 262 86 236 L56 252 C70 290 78 340 80 420 Z" ${paint(P.jersey)}/>
    <path d="M60 248 L90 232" stroke="${shade(P.jersey, 0.7)}" stroke-width="2.5"/>
    <rect x="44" y="186" width="56" height="58" rx="18" ${paint(P.skin)}/>
    <path d="M50 152 C48 140 62 136 66 148 L72 190 L52 194 Z" ${paint(P.skin)}/>
    <path d="M56 204 h30 M56 220 h30" stroke="${P.skinShade}" stroke-width="3.5" stroke-linecap="round"/>
  </g>`;
}

// ---------- pozadí ----------
function backdrop() {
  const r = rng(7);
  let flakes = "";
  for (let i = 0; i < 26; i++) {
    const x = 18 + r() * (W - 36);
    const y = 130 + r() * 360;
    const s = 4 + r() * 6;
    flakes += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(r() * 60).toFixed(0)})" stroke="${P.flake}" stroke-width="${(s / 4).toFixed(1)}" stroke-linecap="round" opacity="${(0.55 + r() * 0.4).toFixed(2)}">
      <path d="M0 ${-s} V${s} M${-s * 0.87} ${-s / 2} L${s * 0.87} ${s / 2} M${-s * 0.87} ${s / 2} L${s * 0.87} ${-s / 2}"/></g>`;
  }
  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
      <rect x="-6" y="0" width="12" height="20" fill="${P.wood}"/>
      <path d="M0 -118 L-34 -58 L-20 -58 L-48 -14 L-30 -14 L-58 26 L58 26 L30 -14 L48 -14 L20 -58 L34 -58 Z" fill="${P.pine}"/>
      <path d="M0 -118 L-34 -58 L-20 -58 L-48 -14 L-30 -14 L-58 26 L0 26 Z" fill="${P.pineDark}"/>
      <path d="M-30 -60 Q-12 -52 0 -64 Q14 -50 32 -60 M-44 -16 Q-20 -6 0 -20 Q20 -6 44 -16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="0.9"/>
    </g>`;
  const star = (x, y, s) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.4 L6.4 8.6 L0 4.4 L-6.4 8.6 L-4.3 1.4 L-10 -3.1 L-2.9 -3.1 Z" fill="${P.gold}"/>`;
  return `
    <rect width="${W}" height="${H}" fill="${P.paper}"/>
    ${flakes}
    ${tree(46, 600, 1.05)}
    ${tree(458, 590, 0.9)}
    ${star(46, 476, 1.1)}
    ${star(458, 476, 0.95)}
    ${star(80, 170, 0.8)}
    ${star(420, 150, 1)}`;
}

function snowDrift() {
  return `
    <path d="M-10 740 L-10 704 C40 684 110 692 170 704 C230 716 300 694 360 690 C420 684 470 696 510 704 L510 740 Z" fill="${P.paper}"/>
    <path d="M-10 704 C40 684 110 692 170 704 C230 716 300 694 360 690 C420 684 470 696 510 704" fill="none" stroke="${P.snowShade}" stroke-width="4"/>
    <path d="M40 724 q30 -10 60 0 M300 726 q36 -12 70 0" fill="none" stroke="${P.snowShade}" stroke-width="3" stroke-linecap="round"/>`;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <title>Lukáš a Pavel z Cyklohomeless v kreslené podobě s vánočními čepicemi</title>
  ${backdrop()}
  <g transform="translate(352 418) rotate(4) scale(1.06)">${personJersey()}${thumbsUp()}</g>
  <g transform="translate(148 404) rotate(-5) scale(1.06)">${personSweater()}</g>
  ${snowDrift()}
</svg>`;

mkdirSync("public/poukaz", { recursive: true });
writeFileSync("public/poukaz/ilustrace.svg", svg);
console.log(`public/poukaz/ilustrace.svg  ${(svg.length / 1024).toFixed(1)} kB`);
