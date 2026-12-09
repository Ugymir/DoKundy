import { VOUCHER_BACKGROUND } from "@/lib/poukaz/voucherAssets";
import Image from "next/image";
import { VOUCHER_VALIDITY_TEXT } from "@/config/poukaz";
import { qrMatrix, qrSvgPath } from "@/lib/poukaz/qr";
import { L, VOUCHER_COLORS, VOUCHER_H, VOUCHER_W, baselineOffset, nameFontSize } from "@/lib/poukaz/voucherLayout";

/** Délka v jednotkách poukazu → šířka kontejneru (poukaz se škáluje jako obrázek). */
const u = (n: number) => `${((n / VOUCHER_W) * 100).toFixed(3)}cqw`;
const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;

/** Jeden řádek textu umístěný podle baseline (jednotky poukazu), výška řádku 1,2 em. */
function Line({
  x = L.x,
  baseline,
  size,
  className = "",
  style,
  children,
}: {
  x?: number;
  baseline: number;
  size: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <p
      className={`absolute whitespace-nowrap ${className}`}
      style={{ left: pct(x, VOUCHER_W), top: pct(baseline - baselineOffset(size, size * 1.2), VOUCHER_H), fontSize: u(size), lineHeight: 1.2, ...style }}
    >
      {children}
    </p>
  );
}

type Props = {
  recipient: string;
  code: string;
  dedication?: string;
  /** URL v QR kódu (u vstupu vede do adminu na kontrolu poukazu). */
  qrValue: string;
  /** Ukázka = přes poukaz diskrétní štítek „Ukázka“. */
  sample?: boolean;
  priority?: boolean;
  sizes?: string;
  className?: string;
};

/**
 * Dárkový poukaz ve stejném rozložení jako PDF (lib/poukaz/pdf.ts, společné lib/poukaz/voucherLayout.ts).
 * Podklad s ilustrací je obrázek, texty jsou živé – škálují se s šířkou přes container query jednotky.
 */
export default function Voucher({ recipient, code, dedication, qrValue, sample, priority, sizes = "(max-width: 768px) 100vw, 720px", className = "" }: Props) {
  const m = qrMatrix(qrValue, "M");
  const nameSize = nameFontSize(recipient);
  // Svislé rozestupy přepočtené z baseline (voucherLayout) na CSS okraje bloků.
  const nameLh = nameSize + L.name.lineGap;
  const nameOff = baselineOffset(nameSize, nameLh);
  const nameTop = L.name.y - nameOff;
  const dedOff = baselineOffset(L.dedication.size, L.dedication.line);
  const aOff = baselineOffset(L.admission.size, L.admission.line);
  const vOff = baselineOffset(L.validity.size, L.validity.line);
  const dedGap = nameOff - nameLh + L.dedication.gap - dedOff;
  const [prevOff, prevLh] = dedication ? [dedOff, L.dedication.line] : [nameOff, nameLh];
  const admissionGap = prevOff - prevLh + L.admission.gap - aOff;
  const validityGap = aOff - L.admission.line + L.validity.gap - vOff;
  return (
    <div
      className={`voucher relative w-full overflow-hidden rounded-[5.81cqw] shadow-[0_24px_60px_-24px_rgb(0_0_0/0.7)] ring-1 ring-black/10 ${className}`}
      style={{ containerType: "inline-size", aspectRatio: `${VOUCHER_W} / ${VOUCHER_H}`, background: VOUCHER_COLORS.paper }}
    >
      <Image
        src={VOUCHER_BACKGROUND}
        alt="Ilustrace: Lukáš a Pavel ve vánočních čepicích stojí s naloženými koly na zasněženém nábřeží, za řekou staré město s věžemi. Nahoře svítí vánoční světýlka."
        fill
        sizes={sizes}
        priority={priority}
        className="pointer-events-none select-none object-cover"
      />

      {/* Hlavička – jednotlivé řádky na baseline z voucherLayout (stejně jako PDF) */}
      <Line baseline={L.eyebrow.y} size={L.eyebrow.size} className="font-semibold uppercase" style={{ letterSpacing: u(L.eyebrow.tracking), color: VOUCHER_COLORS.primary }}>
        Cyklohomeless
      </Line>
      <Line baseline={L.title.y} size={L.title.size} className="font-display font-bold uppercase" style={{ color: VOUCHER_COLORS.ink }}>
        Dárkový poukaz
      </Line>
      <Line baseline={L.forLabel.y} size={L.forLabel.size} className="font-semibold uppercase" style={{ letterSpacing: u(L.forLabel.tracking), color: VOUCHER_COLORS.primary }}>
        Pro
      </Line>

      {/* Jméno → věnování → „Vstup na…“ → platnost: plynulé pořadí, „Vstup na…“ nejvýš na admission.y */}
      <div className="absolute" style={{ left: pct(L.x, VOUCHER_W), top: pct(nameTop, VOUCHER_H), width: pct(L.right - L.x, VOUCHER_W) }}>
        <div style={{ minHeight: u(L.admission.y - aOff - admissionGap - nameTop) }}>
          <p
            className="font-display font-bold line-clamp-2"
            style={{ fontSize: u(nameSize), lineHeight: nameLh / nameSize, color: VOUCHER_COLORS.accent, overflowWrap: "anywhere" }}
          >
            {recipient}
          </p>
          {dedication ? (
            <p
              style={{
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: L.dedication.maxLines,
                overflow: "hidden",
                fontSize: u(L.dedication.size),
                lineHeight: L.dedication.line / L.dedication.size,
                marginTop: u(dedGap),
                color: VOUCHER_COLORS.dedication,
                overflowWrap: "anywhere",
              }}
            >
              „{dedication}“
            </p>
          ) : null}
        </div>
        <p className="font-semibold" style={{ fontSize: u(L.admission.size), lineHeight: L.admission.line / L.admission.size, marginTop: u(admissionGap), color: VOUCHER_COLORS.ink }}>
          Vstup na cestovatelskou přednášku Cyklohomeless pro 1 osobu
        </p>
        <p style={{ fontSize: u(L.validity.size), lineHeight: L.validity.line / L.validity.size, marginTop: u(validityGap), color: VOUCHER_COLORS.ink }}>
          Platnost: {VOUCHER_VALIDITY_TEXT}
        </p>
      </div>

      {/* QR + kód */}
      <div
        className="absolute bg-white"
        style={{ left: pct(L.qr.x, VOUCHER_W), top: pct(L.qr.y, VOUCHER_H), width: pct(L.qr.size, VOUCHER_W), aspectRatio: "1", padding: u(L.qr.pad) }}
      >
        <svg viewBox={`0 0 ${m.length} ${m.length}`} className="block size-full" shapeRendering="crispEdges" role="img" aria-label={`QR kód poukazu ${code}`}>
          <path d={qrSvgPath(m)} fill={VOUCHER_COLORS.dark} />
        </svg>
      </div>
      <Line x={L.code.x} baseline={L.code.labelY} size={L.code.labelSize} className="font-semibold uppercase" style={{ letterSpacing: u(2.4), color: VOUCHER_COLORS.primary }}>
        Kód poukazu
      </Line>
      <Line x={L.code.x} baseline={L.code.y} size={L.code.size} className="font-display font-bold" style={{ letterSpacing: u(L.code.tracking), color: VOUCHER_COLORS.ink }}>
        {code}
      </Line>
      <Line x={L.link.x} baseline={L.link.labelY} size={L.link.labelSize} style={{ color: VOUCHER_COLORS.muted }}>
        Termíny přednášek
      </Line>
      <Line x={L.link.x} baseline={L.link.y} size={L.link.size} className="font-semibold" style={{ color: VOUCHER_COLORS.primary }}>
        cyklohomeless.cz/prednasky
      </Line>

      {sample ? (
        <span
          className="absolute flex items-center justify-center rounded-full bg-accent font-semibold uppercase text-accent-ink"
          style={{ left: pct(939.5, VOUCHER_W), top: pct(640, VOUCHER_H), width: u(92), height: u(33.5), fontSize: u(14), letterSpacing: u(2), paddingLeft: u(2) }}
        >
          Ukázka
        </span>
      ) : null}
    </div>
  );
}
