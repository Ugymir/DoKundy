import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { VOUCHER_VALID_UNTIL } from "@/config/poukaz";
import { isAdmin } from "@/lib/poukaz/auth";
import { normalizeVoucherCode } from "@/lib/poukaz/codes";
import { getVoucherByCode } from "@/lib/poukaz/db";
import { formatDate, formatDateTime } from "@/lib/poukaz/email";
import { cfEnv } from "@/lib/poukaz/env";
import { CodeLookup, LoginForm, VoucherUseToggle } from "../../AdminClient";

export const metadata: Metadata = {
  title: "Kontrola poukazu",
  robots: { index: false, follow: false },
};

/**
 * Sem vede QR kód z poukazu. Bez přihlášení je vidět jen přihlašovací formulář (žádné údaje o poukazu);
 * po přihlášení stav poukazu a přepínač použitý / nepoužitý.
 */
export default async function VoucherCheckPage({
  params,
}: PageProps<"/admin/poukaz/[kod]">) {
  await connection();
  const raw = decodeURIComponent((await params).kod);
  const code = normalizeVoucherCode(raw);
  if (!(await isAdmin())) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-22 pb-16 sm:pt-28">
        <h1 className="font-display text-2xl font-bold uppercase">
          Kontrola poukazu
        </h1>
        <div className="mt-5 rounded-xl border border-line bg-surface p-5">
          <p className="font-semibold">Pro kontrolu poukazu se přihlaste</p>
          <p className="mt-1 text-sm text-muted">
            Po přihlášení se zobrazí stav poukazu {code ?? ""}.
          </p>
          <LoginForm />
        </div>
      </div>
    );
  }
  const env = await cfEnv();
  const v = code ? await getVoucherByCode(env.DB, code) : null;

  const expired =
    new Date() > new Date(`${VOUCHER_VALID_UNTIL}T23:59:59+01:00`);
  const status = !v
    ? {
        tone: "bad",
        title: "Poukaz nenalezen",
        text: `Kód ${code ?? raw} neexistuje. Zkontrolujte opsaný kód.`,
      }
    : v.status !== "paid"
      ? {
          tone: "bad",
          title: "Nezaplacený poukaz",
          text: "Objednávka zatím není zaplacená – poukaz neplatí.",
        }
      : v.used_at
        ? {
            tone: "bad",
            title: "Už použitý",
            text: `Poukaz byl uplatněn ${formatDateTime(v.used_at)}.`,
          }
        : expired
          ? {
              tone: "bad",
              title: "Platnost vypršela",
              text: `Poukaz platil do ${formatDate(`${VOUCHER_VALID_UNTIL}T12:00:00Z`)}.`,
            }
          : {
              tone: "ok",
              title: "Platný poukaz",
              text: "Ještě nebyl použit. Po vpuštění ho přepněte na použitý.",
            };

  const tone =
    status.tone === "ok"
      ? "border-route-benatky bg-route-benatky/15 text-route-benatky"
      : "border-route-zadar bg-route-zadar/15 text-route-zadar";

  return (
    <div className="mx-auto max-w-lg px-4 pt-22 pb-16 sm:pt-28">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold uppercase">
          Kontrola poukazu
        </h1>
        <Link
          href="/admin?stav=paid"
          className="text-sm text-muted underline underline-offset-4"
        >
          Admin
        </Link>
      </div>

      <div
        role="status"
        className={`mt-5 rounded-2xl border-2 p-6 text-center ${tone}`}
      >
        <p className="font-display text-5xl leading-none font-bold uppercase">
          {status.title}
        </p>
        <p className="mt-3 text-base text-ink">{status.text}</p>
      </div>

      {v ? (
        <dl className="mt-5 divide-y divide-line/60 rounded-xl border border-line bg-surface px-5">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">Pro</dt>
            <dd className="text-right text-lg font-semibold">
              {v.recipient_name}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">Kód</dt>
            <dd className="font-mono text-lg tracking-wider">{v.code}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">Objednávka</dt>
            <dd className="text-right">
              {v.buyer_name} · VS {v.vs}
            </dd>
          </div>
        </dl>
      ) : null}

      {v && v.status === "paid" ? (
        <div className="mt-5">
          <VoucherUseToggle
            key={`${v.code}-${v.used_at ?? ""}`}
            code={v.code}
            used={Boolean(v.used_at)}
          />
        </div>
      ) : null}

      <div className="mt-8">
        <p className="mb-2 text-sm text-muted">Další poukaz:</p>
        <CodeLookup />
      </div>
    </div>
  );
}
