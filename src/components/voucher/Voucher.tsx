import { VOUCHER_BACKGROUND } from "@/lib/poukaz/voucherAssets";
import Image from "next/image";
import { VOUCHER_VALIDITY_TEXT } from "@/config/poukaz";
import { qrMatrix, qrSvgPath } from "@/lib/poukaz/qr";
import { L, VOUCHER_COLORS, VOUCHER_H, VOUCHER_W, nameFontSize } from "@/lib/poukaz/voucherLayout";

/** Délka v jednotkách poukazu → šířka kontejneru (poukaz se škáluje jako obrázek). */
const u = (n: number) => `${((n / VOUCHER_W) * 100).toFixed(3)}cqw`;
const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;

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

      <div
        className="absolute flex flex-col"
        style={{ left: pct(L.x, VOUCHER_W), top: pct(L.eyebrow.y - 15, VOUCHER_H), width: pct(L.right - L.x, VOUCHER_W) }}
      >
        <p className="font-semibold uppercase" style={{ fontSize: u(L.eyebrow.size), letterSpacing: u(L.eyebrow.tracking), color: VOUCHER_COLORS.primary, lineHeight: 1.2 }}>
          Cyklohomeless
        </p>
        <p className="font-display font-bold uppercase" style={{ fontSize: u(L.title.size), lineHeight: 1, marginTop: u(12), color: VOUCHER_COLORS.ink }}>
          Dárkový poukaz
        </p>
        <p className="font-semibold uppercase" style={{ fontSize: u(L.forLabel.size), letterSpacing: u(L.forLabel.tracking), marginTop: u(26), color: VOUCHER_COLORS.muted }}>
          Pro
        </p>
        <p
          className="font-display font-bold line-clamp-2"
          style={{ fontSize: u(nameSize), lineHeight: 1.06, marginTop: u(2), color: VOUCHER_COLORS.accent, overflowWrap: "anywhere" }}
        >
          {recipient}
        </p>
        {dedication ? (
          <p className="line-clamp-3" style={{ fontSize: u(L.dedication.size), lineHeight: L.dedication.line / L.dedication.size, marginTop: u(14), color: VOUCHER_COLORS.muted, overflowWrap: "anywhere" }}>
            „{dedication}“
          </p>
        ) : null}
        <p className="font-semibold" style={{ fontSize: u(L.admission.size), lineHeight: L.admission.line / L.admission.size, marginTop: u(dedication ? 22 : 30), color: VOUCHER_COLORS.ink }}>
          Vstup na cestovatelskou přednášku Cyklohomeless pro 1 osobu
        </p>
        <p style={{ fontSize: u(L.validity.size), lineHeight: L.validity.line / L.validity.size, marginTop: u(6), color: VOUCHER_COLORS.muted }}>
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
      <div className="absolute" style={{ left: pct(L.code.x, VOUCHER_W), top: pct(L.code.labelY - 13, VOUCHER_H) }}>
        <p className="font-semibold uppercase" style={{ fontSize: u(L.code.labelSize), letterSpacing: u(2.4), color: VOUCHER_COLORS.muted, lineHeight: 1.2 }}>
          Kód poukazu
        </p>
        <p className="font-display font-bold" style={{ fontSize: u(L.code.size), letterSpacing: u(L.code.tracking), lineHeight: 1.1, color: VOUCHER_COLORS.ink }}>
          {code}
        </p>
        <p style={{ fontSize: u(L.link.labelSize), marginTop: u(10), lineHeight: 1.3, color: VOUCHER_COLORS.muted }}>Termíny přednášek</p>
        <p className="font-semibold" style={{ fontSize: u(L.link.size), lineHeight: 1.3, color: VOUCHER_COLORS.primary }}>
          cyklohomeless.cz/prednasky
        </p>
      </div>

      {sample ? (
        <span
          className="absolute rounded-full bg-accent font-semibold uppercase text-accent-ink"
          style={{ right: u(46), top: u(198), fontSize: u(14), letterSpacing: u(2), padding: `${u(6)} ${u(14)}` }}
        >
          Ukázka
        </span>
      ) : null}
    </div>
  );
}
