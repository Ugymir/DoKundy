import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BANK_ACCOUNT, ORDER_EXPIRY_DAYS, accountDisplay, formatCzk } from "@/config/poukaz";
import CopyButton from "@/components/CopyButton";
import { expiresAt, getOrderByToken, orderState } from "@/lib/poukaz/db";
import { formatDate } from "@/lib/poukaz/email";
import { cfEnv } from "@/lib/poukaz/env";
import { formatIban } from "@/lib/poukaz/iban";
import { qrMatrix, qrSvgPath } from "@/lib/poukaz/qr";
import { spayd } from "@/lib/poukaz/spayd";

export const metadata: Metadata = {
  title: "Platba za dárkový poukaz",
  robots: { index: false, follow: false },
};

export default async function OrderPaymentPage({ params }: PageProps<"/poukaz/objednavka/[token]">) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) notFound();
  const env = await cfEnv();
  const order = await getOrderByToken(env.DB, token);
  if (!order) notFound();

  const state = orderState(order);
  const m = qrMatrix(spayd({ amount: order.amount_czk, vs: order.vs }), "M");
  const rows: [string, string, boolean?][] = [
    ["Číslo účtu", accountDisplay()],
    ["IBAN", formatIban(BANK_ACCOUNT.iban)],
    ["Částka", formatCzk(order.amount_czk), true],
    ["Variabilní symbol", order.vs, true],
    ["Zpráva pro příjemce", "Poukaz Cyklohomeless"],
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 pt-24 pb-20 sm:px-6 lg:pt-32 lg:pb-28">
      {state === "paid" ? (
        <>
          <p className="text-xs font-semibold tracking-[0.24em] text-route-benatky uppercase">Zaplaceno</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase sm:text-6xl">Platba dorazila</h1>
          <p className="mt-4 max-w-[58ch] text-lg text-muted">
            Děkujeme! {order.vouchers_sent_at ? `Poukazy jsme poslali na ${order.buyer_email}.` : `Poukazy vám pošleme na ${order.buyer_email} nejpozději do 24 hodin.`}
          </p>
        </>
      ) : state === "expired" ? (
        <>
          <h1 className="font-display text-5xl font-bold uppercase sm:text-6xl">Objednávka propadla</h1>
          <p className="mt-4 max-w-[58ch] text-lg text-muted">
            Platba nedorazila do {ORDER_EXPIRY_DAYS} dnů, objednávka proto propadla. Jestli jste platili a peníze odešly, napište nám –
            dohledáme to. Jinak můžete{" "}
            <Link href="/poukaz" className="text-primary underline underline-offset-4">
              objednat znovu
            </Link>
            .
          </p>
        </>
      ) : (
        <>
          <p className="text-xs font-semibold tracking-[0.24em] text-accent uppercase">Objednávka přijata</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase sm:text-6xl">Děkujeme! Teď už jen zaplatit</h1>
          <p className="mt-4 max-w-[60ch] text-lg text-muted">
            Platební údaje jsme poslali i na <strong className="text-ink">{order.buyer_email}</strong>. Zaplaťte prosím do{" "}
            {formatDate(expiresAt(order))}, potom objednávka propadá.
          </p>

          <div className="mt-10 grid gap-8 rounded-2xl border border-line bg-surface p-5 sm:p-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
            <figure className="mx-auto w-full max-w-64">
              <div className="rounded-xl bg-white p-3">
                <svg viewBox={`0 0 ${m.length} ${m.length}`} className="block aspect-square w-full" shapeRendering="crispEdges" role="img" aria-label={`QR platba: ${formatCzk(order.amount_czk)}, variabilní symbol ${order.vs}`}>
                  <path d={qrSvgPath(m)} fill="#030a0f" />
                </svg>
              </div>
              <figcaption className="mt-2 text-center text-sm text-muted">Naskenujte v aplikaci své banky (QR Platba)</figcaption>
            </figure>
            <dl className="divide-y divide-line/60">
              {rows.map(([k, v, big]) => (
                <div key={k} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                  <dt className="text-sm text-muted">{k}</dt>
                  <dd className="flex items-center gap-3">
                    <span className={big ? "font-display text-3xl font-bold tabular-nums text-ink" : "font-medium tabular-nums"}>{v}</span>
                    <CopyButton value={k === "Částka" ? String(order.amount_czk) : k === "IBAN" ? BANK_ACCOUNT.iban : v} label={k} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <p className="mt-8 rounded-xl border border-accent/50 bg-accent/10 p-5 text-lg text-ink">
            <strong>Poukaz vám pošleme e-mailem do 24 hodin od přijetí platby.</strong>{" "}
            <span className="text-muted">Platby kontrolujeme ručně, proto nepřijde hned po zaplacení.</span>
          </p>
        </>
      )}

      <section className="mt-12" aria-labelledby="rekapitulace">
        <h2 id="rekapitulace" className="font-display text-3xl font-bold uppercase">
          Rekapitulace
        </h2>
        <ul className="mt-4 divide-y divide-line/60 rounded-xl border border-line">
          {order.vouchers.map((v, i) => (
            <li key={v.id} className="flex justify-between gap-4 px-5 py-3">
              <span>
                {i + 1}. {v.recipient_name}
                {v.dedication ? <span className="mt-0.5 block text-sm text-muted">„{v.dedication}“</span> : null}
              </span>
              <span className="text-muted">{formatCzk(order.amount_czk / order.quantity)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-4 px-5 py-3 font-semibold">
            <span>Celkem</span>
            <span>{formatCzk(order.amount_czk)}</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
