import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import Voucher from "@/components/voucher/Voucher";
import { normalizeVoucherCode } from "@/lib/poukaz/codes";
import { getVoucherByCode } from "@/lib/poukaz/db";
import { formatDate } from "@/lib/poukaz/email";
import { cfEnv } from "@/lib/poukaz/env";
import { voucherCheckUrl } from "@/lib/poukaz/voucherLayout";

export const metadata: Metadata = {
  title: "Dárkový poukaz",
  robots: { index: false, follow: false },
};

/** Webová verze poukazu – jen pro zaplacené objednávky. Dá se vytisknout (A5 na šířku). */
export default async function VoucherPage({ params }: PageProps<"/poukaz/[kod]">) {
  const code = normalizeVoucherCode(decodeURIComponent((await params).kod));
  if (!code) notFound();
  const env = await cfEnv();
  const v = await getVoucherByCode(env.DB, code);
  if (!v || v.status !== "paid") notFound();

  return (
    <div className="voucher-print-page mx-auto max-w-5xl px-4 pt-24 pb-16 sm:px-6 lg:pt-28 print:m-0 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase sm:text-4xl">Dárkový poukaz</h1>
          <p className="mt-1 text-muted">
            Pro {v.recipient_name} · kód <span className="font-mono">{v.code}</span>
          </p>
        </div>
        <PrintButton className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-ink transition-colors duration-200 hover:bg-accent/85" />
      </div>

      {v.used_at ? (
        <p className="mb-6 rounded-xl border border-route-zadar/60 bg-route-zadar/10 px-5 py-3 font-medium print:hidden">
          Tento poukaz už byl použit {formatDate(v.used_at)}.
        </p>
      ) : null}

      <Voucher recipient={v.recipient_name} dedication={v.dedication} code={v.code} qrValue={voucherCheckUrl(v.code)} priority sizes="(max-width: 1024px) 100vw, 1024px" />

      <div className="mt-8 grid gap-6 text-muted sm:grid-cols-3 print:hidden">
        <p>
          <strong className="block text-ink">Vytisknout</strong>
          Formát A5 na šířku (nebo A4 a přestřihnout). V dialogu tisku zapněte „Grafika na pozadí“.
        </p>
        <p>
          <strong className="block text-ink">Nebo poslat dál</strong>
          Odkaz na tuto stránku můžete rovnou přeposlat obdarovanému.
        </p>
        <p>
          <strong className="block text-ink">U vstupu</strong>
          Stačí ukázat QR kód – vytištěný nebo v mobilu.{" "}
          <Link href="/prednasky" className="text-primary underline underline-offset-4">
            Termíny přednášek
          </Link>
        </p>
      </div>
    </div>
  );
}
