import Link from "next/link";
import { REGULAR_PRICE_CZK, SALES_END, SAMPLE_CODE, SAMPLE_DEDICATION, SAMPLE_RECIPIENT, VOUCHER_PRICE_CZK } from "@/config/poukaz";
import { voucherCheckUrl } from "@/lib/poukaz/voucherLayout";
import HideAfter from "@/components/HideAfter";
import Voucher from "@/components/voucher/Voucher";

/**
 * Blok „Dárkový poukaz na přednášku“ pod sekcí přednášek (úvod i /prednasky).
 * Stránky jsou statické, proto konec prodeje hlídá HideAfter v prohlížeči.
 */
export default function GiftVoucherCta({ id, className = "" }: { id?: string; className?: string }) {
  return (
    <HideAfter until={SALES_END}>
    <section id={id} aria-labelledby={id ? `${id}-nadpis` : undefined} className={`scroll-mt-20 ${className}`}>
      <div className="relative overflow-hidden rounded-2xl border border-accent/40 bg-surface">
        <div className="absolute inset-y-0 left-0 w-1 bg-accent" aria-hidden="true" />
        <div className="grid items-center gap-8 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:gap-10 lg:p-10">
          <div>
            <p className="text-xs font-semibold tracking-[0.24em] text-accent uppercase">Vánoční akce</p>
            <h2 id={id ? `${id}-nadpis` : undefined} className="mt-2 font-display text-4xl font-bold uppercase sm:text-5xl">
              Dárkový poukaz na přednášku
            </h2>
            <p className="mt-4 max-w-[48ch] text-lg text-muted">
              Darujte večer plný kilometrů, fotek a historek z cest. Poukaz platí na kteroukoli naši přednášku – vytisknete ho,
              nebo pošlete e-mailem.
            </p>
            <p className="mt-5 flex items-baseline gap-3">
              <span className="font-display text-5xl font-bold text-accent">{VOUCHER_PRICE_CZK} Kč</span>
              <span className="text-muted">
                místo <s>{REGULAR_PRICE_CZK} Kč</s>
              </span>
            </p>
            <Link
              href="/poukaz"
              className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-lg bg-accent px-6 py-3.5 font-semibold text-accent-ink transition-colors duration-200 hover:bg-accent/85"
            >
              Koupit poukaz
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </Link>
          </div>
          <Link href="/poukaz" aria-label="Ukázka dárkového poukazu – přejít na objednávku" className="block -rotate-[1.5deg] transition-transform duration-300 hover:rotate-0">
            <Voucher
              recipient={SAMPLE_RECIPIENT}
              dedication={SAMPLE_DEDICATION}
              code={SAMPLE_CODE}
              qrValue={voucherCheckUrl(SAMPLE_CODE)}
              sample
              sizes="(max-width: 768px) 92vw, 560px"
            />
          </Link>
        </div>
      </div>
    </section>
    </HideAfter>
  );
}
