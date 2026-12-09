import { VOUCHER_BACKGROUND } from "@/lib/poukaz/voucherAssets";
import Image from "next/image";
import { qrMatrix, qrSvgPath } from "@/lib/poukaz/qr";
import { L, VOUCHER_COLORS, VOUCHER_H, VOUCHER_W, baselineOffset, voucherTextLayout } from "@/lib/poukaz/voucherLayout";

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
  const t = voucherTextLayout(recipient, dedication);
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

      {/* Jméno, věnování, „Vstup na…“, platnost – řádky ze společného rozložení (stejně jako PDF) */}
      {(
        [
          [t.name, "font-display font-bold", VOUCHER_COLORS.accent],
          [t.dedication, "", VOUCHER_COLORS.dedication],
          [t.admission, "font-semibold", VOUCHER_COLORS.ink],
          [t.validity, "", VOUCHER_COLORS.ink],
        ] as const
      ).map(([block, cls, color], bi) =>
        block?.lines.map((ln, i) => (
          <Line key={`${bi}-${i}`} baseline={block.baselines[i]} size={block.size} className={cls} style={{ color }}>
            {ln}
          </Line>
        )),
      )}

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
