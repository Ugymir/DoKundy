// Barvy webu (OKLCH z globals.css / DESIGN.md) převedené na sRGB hex
// pro SVG rasterizované přes resvg a pro PDF.

export function oklchToHex(L, C, hDeg) {
  const h = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((x) => {
    const v = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, v)) * 255);
  });
  return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export const C = {
  bg: oklchToHex(0.14, 0.018, 230),
  sea: oklchToHex(0.122, 0.018, 235),
  surface: oklchToHex(0.185, 0.02, 230),
  raised: oklchToHex(0.24, 0.024, 230),
  line: oklchToHex(0.32, 0.025, 230),
  land: oklchToHex(0.205, 0.02, 230),
  landLit: oklchToHex(0.27, 0.025, 228),
  coast: oklchToHex(0.42, 0.035, 220),
  ink: oklchToHex(0.965, 0.008, 210),
  muted: oklchToHex(0.78, 0.02, 215),
  primary: oklchToHex(0.75, 0.08, 200),
  accent: oklchToHex(0.85, 0.14, 90),
  accentInk: oklchToHex(0.2, 0.03, 250),
  innsbruck: oklchToHex(0.75, 0.08, 200),
  zadar: oklchToHex(0.73, 0.13, 35),
  benatky: oklchToHex(0.76, 0.1, 150),
  kunda: oklchToHex(0.85, 0.14, 90),
  snow: oklchToHex(0.95, 0.015, 230),
  snowShade: oklchToHex(0.82, 0.03, 235),
  silhouette: oklchToHex(0.1, 0.015, 240),
  pine: oklchToHex(0.42, 0.08, 160),
  pineDark: oklchToHex(0.32, 0.06, 165),
  red: oklchToHex(0.6, 0.18, 25),
  wood: oklchToHex(0.3, 0.03, 60),
};

/** Deterministický generátor náhodných čísel (ať se ilustrace při každém spuštění nemění). */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
