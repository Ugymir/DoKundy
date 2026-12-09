import { VOUCHER_OG_IMAGE } from "@/lib/poukaz/voucherAssets";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  CHRISTMAS_DELIVERY_NOTE,
  ORDER_EXPIRY_DAYS,
  REGULAR_PRICE_CZK,
  SAMPLE_CODE,
  SAMPLE_DEDICATION,
  SALES_END_TEXT,
  SAMPLE_RECIPIENT,
  VOUCHER_PRICE_CZK,
  VOUCHER_VALIDITY_TEXT,
  salesOpen,
} from "@/config/poukaz";
import { voucherCheckUrl } from "@/lib/poukaz/voucherLayout";
import Voucher from "@/components/voucher/Voucher";
import OrderForm from "./OrderForm";

const title = "Dárkový poukaz na přednášku";
const description = `Darujte zážitek pod stromeček: poukaz na cestovatelskou přednášku Cyklohomeless o bikepackingu napříč Evropou za vánočních ${VOUCHER_PRICE_CZK} Kč (běžně ${REGULAR_PRICE_CZK} Kč).`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/poukaz" },
  openGraph: {
    title: `${title} · Cyklohomeless`,
    description,
    url: "/poukaz",
    locale: "cs_CZ",
    type: "website",
    images: [
      {
        url: VOUCHER_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: `Ukázka dárkového poukazu Cyklohomeless – vánoční akce za ${VOUCHER_PRICE_CZK} Kč`,
      },
    ],
  },
  twitter: { card: "summary_large_image", title: `${title} · Cyklohomeless`, description, images: [VOUCHER_OG_IMAGE] },
};

const steps = [
  { t: "Objednáte a zaplatíte", d: "Vyplníte jména obdarovaných a zaplatíte převodem – nejrychleji QR kódem v bankovní aplikaci." },
  { t: "Do 24 hodin přijde poukaz", d: "Platby kontrolujeme ručně. Do 24 hodin od přijetí platby vám pošleme poukazy e-mailem jako PDF." },
  { t: "Vytisknete nebo pošlete dál", d: "Dáte pod stromeček na papíře, nebo přepošlete. U vstupu stačí ukázat QR kód z poukazu." },
];

export default async function PoukazPage() {
  await connection(); // konec prodeje se vyhodnocuje při každém požadavku
  const open = salesOpen();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-24 pb-20 sm:px-6 lg:pt-32 lg:pb-28">
      {/* ---------- Úvod ---------- */}
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
        <div>
          <p className="text-xs font-semibold tracking-[0.24em] text-accent uppercase">Vánoční akce</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase sm:text-6xl">{title}</h1>
          <p className="mt-5 max-w-[52ch] text-lg text-muted">
            Večer plný kilometrů, fotek a historek z cest do Innsbrucku, Benátek, Zadaru i estonské Kundy. Poukaz platí na
            kteroukoli naši přednášku – a s vlastním jménem obdarovaného se dobře vyjímá pod stromečkem.
          </p>
          <p className="mt-6 flex items-baseline gap-3">
            <span className="font-display text-6xl font-bold text-accent">{VOUCHER_PRICE_CZK} Kč</span>
            <span className="text-lg text-muted">
              místo <s>{REGULAR_PRICE_CZK} Kč</s> na místě
            </span>
          </p>
          {open ? (
            <p className="mt-2 font-medium text-ink">
              Poukaz je možné pořídit do <strong className="text-accent">{SALES_END_TEXT}</strong>.
            </p>
          ) : null}
          {open ? (
            <a
              href="#objednavka"
              className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-lg bg-accent px-6 py-3.5 font-semibold text-accent-ink transition-colors duration-200 hover:bg-accent/85 lg:hidden"
            >
              Objednat poukaz
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14m-6-6 6 6 6-6" />
              </svg>
            </a>
          ) : null}
        </div>
        <Voucher
          recipient={SAMPLE_RECIPIENT}
          dedication={SAMPLE_DEDICATION}
          code={SAMPLE_CODE}
          qrValue={voucherCheckUrl(SAMPLE_CODE)}
          sample
          priority
          sizes="(max-width: 1024px) 92vw, 680px"
        />
      </div>

      {/* ---------- Jak to funguje + formulář ---------- */}
      <div className="mt-16 grid gap-12 lg:mt-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase sm:text-4xl">Jak to funguje</h2>
          <ol className="mt-6 space-y-6">
            {steps.map((s, i) => (
              <li key={s.t} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-accent/60 font-display text-xl font-bold text-accent">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold uppercase">{s.t}</h3>
                  <p className="mt-1 text-muted">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>

          <h2 className="mt-12 font-display text-3xl font-bold uppercase sm:text-4xl">Co poukaz obsahuje</h2>
          <ul className="mt-5 space-y-2.5 text-muted">
            {[
              "Vstup na cestovatelskou přednášku Cyklohomeless pro 1 osobu",
              `Platnost ${VOUCHER_VALIDITY_TEXT}`,
              "Jméno obdarovaného a vaše věnování (každý poukaz může mít jiné)",
              "Vlastní kód a QR kód pro kontrolu u vstupu",
              "PDF k tisku (A5 na šířku) i webovou verzi do mobilu",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <svg className="mt-1 shrink-0 text-accent" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 12 5 5 9-10" />
                </svg>
                <span>{t}</span>
              </li>
            ))}
          </ul>

          <div className="mt-10 rounded-xl border border-line bg-surface p-5 text-sm text-muted">
            <p>
              Poukazy prodáváme do {SALES_END_TEXT}. <strong className="text-ink">{CHRISTMAS_DELIVERY_NOTE}</strong> Nezaplacená
              objednávka po {ORDER_EXPIRY_DAYS} dnech propadá.
            </p>
            <p className="mt-2">
              Když se přednáška ve vašem městě nakonec nekoná, poukaz platí na kteroukoli jinou. A když obdarovanému nebude vyhovovat žádný
              termín ani místo, peníze mu vrátíme. Podrobnosti v{" "}
              <Link href="/obchodni-podminky-poukazy" className="text-primary underline underline-offset-4">
                obchodních podmínkách
              </Link>
              .
            </p>
          </div>
        </div>

        <section id="objednavka" aria-labelledby="objednavka-nadpis" className="scroll-mt-24">
          <div className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
            <h2 id="objednavka-nadpis" className="font-display text-3xl font-bold uppercase sm:text-4xl">
              Objednávka
            </h2>
            {open ? (
              <div className="mt-6">
                <OrderForm />
              </div>
            ) : (
              <div className="mt-6 space-y-4 text-muted">
                <p className="text-lg text-ink">Vánoční prodej poukazů už skončil. Díky všem, kdo darovali!</p>
                <p>
                  Termíny přednášek najdete na stránce{" "}
                  <Link href="/prednasky" className="font-medium text-primary underline underline-offset-4">
                    Přednášky
                  </Link>
                  . Už koupené poukazy samozřejmě platí dál.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
