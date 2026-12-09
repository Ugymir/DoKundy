import qrcode from "qrcode-generator";

export type QrMatrix = boolean[][];

/** QR matice. Pro platby stačí úroveň M (doporučení ČBA), pro krátké kódy na poukazu dáme Q. */
export function qrMatrix(data: string, level: "L" | "M" | "Q" | "H" = "M"): QrMatrix {
  const qr = qrcode(0, level);
  qr.addData(data, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

/** SVG path (jednotka = 1 modul) – vykreslí se jako `<path d=… />` ve viewBoxu 0 0 n n. */
export function qrSvgPath(m: QrMatrix): string {
  let d = "";
  m.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w]) w++;
      d += `M${x} ${y}h${w}v1h-${w}z`;
      x += w;
    }
  });
  return d;
}

// ---------- PNG (pro e-maily – Gmail nezobrazí SVG ani data: URI) ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

async function zlibDeflate(data: Uint8Array): Promise<Uint8Array> {
  // "deflate" = zlib formát (RFC 1950), přesně co chce PNG IDAT
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Černobílé PNG z QR matice; `scale` px na modul, `margin` modulů tichá zóna. */
export async function qrPng(m: QrMatrix, scale = 8, margin = 4): Promise<Uint8Array> {
  const n = m.length;
  const size = (n + margin * 2) * scale;
  const rowLen = size + 1; // filtr byte + 8bit šedá
  const raw = new Uint8Array(rowLen * size).fill(255);
  for (let y = 0; y < size; y++) {
    raw[y * rowLen] = 0;
    const my = Math.floor(y / scale) - margin;
    if (my < 0 || my >= n) continue;
    for (let x = 0; x < size; x++) {
      const mx = Math.floor(x / scale) - margin;
      if (mx >= 0 && mx < n && m[my][mx]) raw[y * rowLen + 1 + x] = 0;
    }
  }
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, size);
  v.setUint32(4, size);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // grayscale
  const idat = await zlibDeflate(raw);
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
