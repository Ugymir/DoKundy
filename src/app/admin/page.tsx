import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { formatCzk } from "@/config/poukaz";
import { isAdmin } from "@/lib/poukaz/auth";
import { expiresAt, listOrders, listUsedVouchers, orderState, stateCounts, type OrderState, type OrderWithVouchers, type UsedVoucher } from "@/lib/poukaz/db";
import { formatDate, formatDateTime } from "@/lib/poukaz/email";
import { cfEnv } from "@/lib/poukaz/env";
import { CodeLookup, DeleteExpiredButton, LoginForm, LogoutButton, OrderActions, VoucherUnuseButton } from "./AdminClient";

export const metadata: Metadata = {
  title: "Admin – poukazy",
  robots: { index: false, follow: false },
};

/** Záložky: tři stavy objednávek + „Uplatněné“ = jednotlivé poukazy naskenované u vstupu. */
type Tab = OrderState | "used";
const TABS: { state: Tab; label: string }[] = [
  { state: "pending", label: "Čeká na platbu" },
  { state: "paid", label: "Zaplaceno" },
  { state: "used", label: "Uplatněné" },
  { state: "expired", label: "Propadlé" },
];

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await connection();
  if (!(await isAdmin())) {
    return (
      <div className="mx-auto max-w-5xl px-4 pt-24 pb-20 sm:px-6 lg:pt-28">
        <h1 className="font-display text-4xl font-bold uppercase">Admin poukazů</h1>
        <LoginForm />
      </div>
    );
  }

  const sp = await searchParams;
  const stav = (Array.isArray(sp.stav) ? sp.stav[0] : sp.stav) as Tab | undefined;
  const state: Tab = TABS.some((t) => t.state === stav) ? stav! : "pending";
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 60) || undefined;

  const env = await cfEnv();
  const [counts, orders, used] = await Promise.all([
    stateCounts(env.DB),
    state === "used" ? Promise.resolve([] as OrderWithVouchers[]) : listOrders(env.DB, state, q),
    state === "used" ? listUsedVouchers(env.DB, q) : Promise.resolve([] as UsedVoucher[]),
  ]);
  const tabCount = (t: Tab) => (t === "used" ? counts.usedVouchers : counts[t]);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-24 pb-20 sm:px-6 lg:pt-28">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-display text-4xl font-bold uppercase">Admin poukazů</h1>
        <LogoutButton />
      </div>

      {/* souhrn */}
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Prodané poukazy", String(counts.soldVouchers)],
          ["Utrženo", formatCzk(counts.revenue)],
          ["Čeká na platbu", String(counts.pending)],
          ["Uplatněné", `${counts.usedVouchers} / ${counts.soldVouchers}`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-surface p-4">
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="mt-1 font-display text-3xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>

      {/* kontrola poukazu */}
      <section className="mt-6 rounded-xl border border-line bg-surface p-4" aria-labelledby="kontrola">
        <h2 id="kontrola" className="font-display text-xl font-bold uppercase">
          Kontrola poukazu u vstupu
        </h2>
        <p className="mt-1 text-sm text-muted">Zadejte kód, nebo naskenujte QR kód z poukazu fotoaparátem telefonu.</p>
        <div className="mt-3">
          <CodeLookup />
        </div>
      </section>

      {/* záložky */}
      <nav aria-label="Stav objednávek" className="mt-8 flex flex-wrap gap-2 border-b border-line">
        {TABS.map((t) => {
          const active = t.state === state;
          return (
            <Link
              key={t.state}
              href={`/admin?stav=${t.state}`}
              aria-current={active ? "page" : undefined}
              className={`-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3 font-medium transition-colors duration-200 ${
                active ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {t.label}
              <span className="rounded-full bg-raised px-2 py-0.5 text-xs tabular-nums">{tabCount(t.state)}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <form className="flex w-full gap-2 sm:w-auto" action="/admin">
          <input type="hidden" name="stav" value={state} />
          <label htmlFor="q" className="sr-only">
            Hledat
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="VS, jméno, e-mail, kód…"
            className="block w-full min-w-0 rounded-lg border border-line bg-bg px-3 py-2.5 sm:w-72 focus:border-primary focus:outline-none"
          />
          <button type="submit" className="rounded-lg border border-line px-4 font-medium hover:bg-raised">
            Hledat
          </button>
          {q ? (
            <Link href={`/admin?stav=${state}`} className="self-center text-sm text-muted underline underline-offset-4">
              Zrušit
            </Link>
          ) : null}
        </form>
        {state === "expired" && counts.expired > 0 ? <DeleteExpiredButton count={counts.expired} /> : null}
      </div>

      {state === "used" ? (
        used.length === 0 ? (
          <p className="mt-10 text-center text-muted">{q ? "Nic nenalezeno." : "Zatím žádný uplatněný poukaz."}</p>
        ) : (
          <ul className="mt-6 space-y-3">
            {used.map((v) => (
              <li key={v.id} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                  <div>
                    <p className="text-lg font-semibold">{v.recipient_name}</p>
                    {v.dedication ? <p className="text-sm text-muted">„{v.dedication}“</p> : null}
                  </div>
                  <div className="sm:text-right">
                    <Link href={`/admin/poukaz/${v.code}`} className="font-mono text-lg font-bold tracking-wider hover:text-primary">
                      {v.code}
                    </Link>
                    <p className="text-sm font-medium text-route-zadar">Uplatněno {v.used_at ? formatDateTime(v.used_at) : ""}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-3 text-sm">
                  <p className="text-muted">
                    Objednávka <span className="font-mono text-ink">{v.vs}</span> · {v.buyer_name}
                    {v.quantity > 1 ? ` · ${v.quantity} poukazy` : ""}
                  </p>
                  <VoucherUnuseButton code={v.code} />
                </div>
              </li>
            ))}
          </ul>
        )
      ) : null}

      {/* objednávky */}
      {state === "used" ? null : orders.length === 0 ? (
        <p className="mt-10 text-center text-muted">{q ? "Nic nenalezeno." : "Žádné objednávky v tomhle stavu."}</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => {
            const st = orderState(o);
            return (
              <li key={o.id} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs tracking-wider text-muted uppercase">Variabilní symbol</p>
                    <p className="font-mono text-3xl font-bold tracking-wider text-accent tabular-nums select-all">{o.vs}</p>
                  </div>
                  <div className="sm:text-right">
                    <p className="font-display text-3xl font-bold">{formatCzk(o.amount_czk)}</p>
                    <p className="text-sm text-muted">
                      {o.quantity} × poukaz · {formatDateTime(o.created_at)}
                    </p>
                    {st === "paid" ? <UsedBadge used={o.vouchers.filter((v) => v.used_at).length} total={o.vouchers.length} /> : null}
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="font-semibold">{o.buyer_name}</p>
                    <a href={`mailto:${o.buyer_email}`} className="break-all text-primary underline-offset-4 hover:underline">
                      {o.buyer_email}
                    </a>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {o.vouchers.map((v) => (
                      <li key={v.id} className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span>
                          {v.recipient_name}
                          {v.dedication ? <span className="block text-xs text-muted">„{v.dedication}“</span> : null}
                        </span>
                        {st === "paid" ? (
                          <Link href={`/admin/poukaz/${v.code}`} className="font-mono text-xs text-muted hover:text-ink">
                            {v.code}
                            {v.used_at ? <span className="ml-1.5 rounded bg-route-zadar/20 px-1.5 py-0.5 font-sans text-route-zadar">uplatněný</span> : null}
                          </Link>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  {st === "paid" ? (
                    <>
                      <span className="text-route-benatky">Zaplaceno {o.paid_at ? formatDateTime(o.paid_at) : ""}</span>
                      {o.vouchers_sent_at ? (
                        <span className="font-medium text-route-benatky">
                          Poukazy odeslány {formatDateTime(o.vouchers_sent_at)}
                          {o.send_count > 1 ? ` (${o.send_count}×)` : ""}
                        </span>
                      ) : (
                        <span className="font-medium text-route-zadar">Poukazy zatím neodeslány</span>
                      )}
                    </>
                  ) : st === "expired" ? (
                    <span className="text-route-zadar">Propadlo {formatDate(expiresAt(o))}</span>
                  ) : (
                    <span className="text-muted">Splatnost do {formatDate(expiresAt(o))}</span>
                  )}
                  {o.last_send_error ? <span className="w-full text-route-zadar">Chyba při odeslání: {o.last_send_error}</span> : null}
                </div>

                <div className="mt-4 border-t border-line/60 pt-4">
                  <OrderActions id={o.id} vs={o.vs} amount={formatCzk(o.amount_czk)} state={st} sent={Boolean(o.vouchers_sent_at)} count={o.quantity} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** „Uplatněno 1 / 3“ u zaplacené objednávky. */
function UsedBadge({ used, total }: { used: number; total: number }) {
  const all = used === total;
  return (
    <p
      className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold tabular-nums ${
        used === 0 ? "bg-raised text-muted" : all ? "bg-route-zadar/20 text-route-zadar" : "bg-accent/15 text-accent"
      }`}
    >
      Uplatněno {used} / {total}
      <span className="sr-only">{all ? " – všechny poukazy z objednávky jsou uplatněné" : ""}</span>
    </p>
  );
}
