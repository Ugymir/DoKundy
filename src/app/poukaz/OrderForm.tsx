"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { DEDICATION_MAX, MAX_VOUCHERS, NAME_MAX, VOUCHER_PRICE_CZK, formatCzk } from "@/config/poukaz";
import { hasErrors, normalizeOrder, orderTotal, validateOrder, type OrderErrors, type Recipient } from "@/lib/poukaz/validate";

const inputCls =
  "mt-1.5 block w-full rounded-lg border bg-bg px-4 py-3 text-base text-ink placeholder:text-muted/55 transition-colors duration-200 focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-primary";

function FieldError({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-route-zadar">
      {msg}
    </p>
  );
}

export default function OrderForm() {
  const router = useRouter();
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [recipients, setRecipients] = useState<Recipient[]>([{ name: "", dedication: "" }]);
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<OrderErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [serverError, setServerError] = useState("");

  const count = recipients.length;

  const setCount = (n: number) => {
    const next = Math.max(1, Math.min(MAX_VOUCHERS, n));
    setRecipients((r) =>
      next > r.length ? [...r, ...Array.from({ length: next - r.length }, () => ({ name: "", dedication: "" }))] : r.slice(0, next),
    );
  };
  const updateRecipient = (i: number, patch: Partial<Recipient>) =>
    setRecipients((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const copyDedicationToAll = () => setRecipients((r) => r.map((x) => ({ ...x, dedication: r[0].dedication })));

  const focusFirstError = () => {
    requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    const input = normalizeOrder({ buyerName, buyerEmail, recipients, consent });
    const errs = validateOrder(input);
    setErrors(errs);
    if (hasErrors(errs)) {
      focusFirstError();
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/poukaz/objednavka", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, website }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; token?: string; error?: string; errors?: OrderErrors };
      if (!res.ok || !data.token) {
        if (data.errors) {
          setErrors(data.errors);
          focusFirstError();
        }
        setServerError(data.error ?? "Objednávku se nepodařilo odeslat. Zkuste to prosím znovu.");
        setStatus("idle");
        return;
      }
      setStatus("done");
      router.push(`/poukaz/objednavka/${data.token}`);
    } catch {
      setServerError("Nepodařilo se spojit se serverem. Zkontrolujte připojení a zkuste to znovu.");
      setStatus("idle");
    }
  };

  const err = (k: keyof OrderErrors) => (errors[k] ? `${uid}-${k}-err` : undefined);

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-6" aria-describedby={serverError ? `${uid}-server` : undefined}>
      <fieldset className="space-y-4">
        <legend className="font-display text-2xl font-bold uppercase">Kupující</legend>
        <p className="-mt-2 text-sm text-muted">Na tenhle e-mail pošleme platební údaje a potom poukazy.</p>
        <div>
          <label htmlFor={`${uid}-name`} className="font-medium">
            Jméno a příjmení
          </label>
          <input
            id={`${uid}-name`}
            name="name"
            autoComplete="name"
            required
            maxLength={NAME_MAX}
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            aria-invalid={errors.buyerName ? true : undefined}
            aria-describedby={err("buyerName")}
            className={`${inputCls} ${errors.buyerName ? "border-route-zadar" : "border-line"}`}
          />
          <FieldError id={`${uid}-buyerName-err`} msg={errors.buyerName} />
        </div>
        <div>
          <label htmlFor={`${uid}-email`} className="font-medium">
            E-mail
          </label>
          <input
            id={`${uid}-email`}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={buyerEmail}
            onChange={(e) => setBuyerEmail(e.target.value)}
            aria-invalid={errors.buyerEmail ? true : undefined}
            aria-describedby={err("buyerEmail")}
            className={`${inputCls} ${errors.buyerEmail ? "border-route-zadar" : "border-line"}`}
          />
          <FieldError id={`${uid}-buyerEmail-err`} msg={errors.buyerEmail} />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-2xl font-bold uppercase">Poukazy</legend>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span id={`${uid}-count-label`} className="font-medium">
            Počet poukazů
          </span>
          <div className="flex items-center rounded-lg border border-line" role="group" aria-labelledby={`${uid}-count-label`}>
            <button
              type="button"
              onClick={() => setCount(count - 1)}
              disabled={count <= 1}
              aria-label="Ubrat poukaz"
              className="flex size-12 items-center justify-center rounded-l-lg text-xl transition-colors duration-200 hover:bg-raised disabled:opacity-35 disabled:hover:bg-transparent"
            >
              −
            </button>
            <output aria-live="polite" className="w-12 text-center font-display text-2xl font-bold">
              {count}
            </output>
            <button
              type="button"
              onClick={() => setCount(count + 1)}
              disabled={count >= MAX_VOUCHERS}
              aria-label="Přidat poukaz"
              className="flex size-12 items-center justify-center rounded-r-lg text-xl transition-colors duration-200 hover:bg-raised disabled:opacity-35 disabled:hover:bg-transparent"
            >
              +
            </button>
          </div>
        </div>
        <p className="text-sm text-muted">Jeden poukaz = jedno jméno. Každý obdarovaný dostane vlastní poukaz s vlastním kódem a může mít i vlastní věnování.</p>

        <ol className="space-y-4">
          {recipients.map((r, i) => {
            const itemErr = errors.recipientItems?.[i];
            const dedErr = errors.dedicationItems?.[i];
            const fid = `${uid}-r${i}`;
            const did = `${uid}-d${i}`;
            const n = count > 1 ? ` ${i + 1}` : "";
            return (
              <li key={i} className="rounded-xl border border-line bg-bg/50 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-lg font-bold uppercase text-accent">{count > 1 ? `Poukaz ${i + 1}` : "Poukaz"}</span>
                  {count > 1 ? (
                    <button
                      type="button"
                      onClick={() => setRecipients((list) => list.filter((_, j) => j !== i))}
                      aria-label={`Odebrat poukaz ${i + 1}${r.name ? ` (${r.name})` : ""}`}
                      className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm text-muted transition-colors duration-200 hover:bg-raised hover:text-ink"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                      Odebrat
                    </button>
                  ) : null}
                </div>

                <label htmlFor={fid} className="mt-2 block font-medium">
                  Jméno obdarovaného<span className="sr-only">{n}</span>
                </label>
                <input
                  id={fid}
                  autoComplete="off"
                  required
                  maxLength={NAME_MAX}
                  placeholder="Jak má jméno stát na poukazu"
                  value={r.name}
                  onChange={(e) => updateRecipient(i, { name: e.target.value })}
                  aria-invalid={itemErr ? true : undefined}
                  aria-describedby={itemErr ? `${fid}-err` : undefined}
                  className={`${inputCls} ${itemErr ? "border-route-zadar" : "border-line"}`}
                />
                <FieldError id={`${fid}-err`} msg={itemErr} />

                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <label htmlFor={did} className="font-medium">
                    Věnování<span className="sr-only">{n}</span> <span className="font-normal text-muted">(nepovinné)</span>
                  </label>
                  <span className={`text-sm tabular-nums ${r.dedication.length > DEDICATION_MAX ? "text-route-zadar" : "text-muted"}`} aria-hidden="true">
                    {r.dedication.length}/{DEDICATION_MAX}
                  </span>
                </div>
                <textarea
                  id={did}
                  rows={2}
                  maxLength={DEDICATION_MAX}
                  placeholder="Např. Ať tě to taky chytne. Veselé Vánoce!"
                  value={r.dedication}
                  onChange={(e) => updateRecipient(i, { dedication: e.target.value })}
                  aria-invalid={dedErr ? true : undefined}
                  aria-describedby={dedErr ? `${did}-err` : undefined}
                  className={`${inputCls} resize-none ${dedErr ? "border-route-zadar" : "border-line"}`}
                />
                <FieldError id={`${did}-err`} msg={dedErr} />
                {i === 0 && count > 1 && r.dedication.trim() ? (
                  <button
                    type="button"
                    onClick={copyDedicationToAll}
                    className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Použít toto věnování u všech poukazů
                  </button>
                ) : null}
              </li>
            );
          })}
        </ol>
        {count < MAX_VOUCHERS ? (
          <button
            type="button"
            onClick={() => {
              setCount(count + 1);
              requestAnimationFrame(() => document.getElementById(`${uid}-r${count}`)?.focus());
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-dashed border-line px-4 py-2.5 font-medium text-primary transition-colors duration-200 hover:border-primary hover:bg-raised"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              +
            </span>
            Přidat další osobu
          </button>
        ) : (
          <p className="text-sm text-muted">Najednou jde objednat nejvýš {MAX_VOUCHERS} poukazů.</p>
        )}
      </fieldset>

      {/* Honeypot – lidé ho nevidí, roboti vyplní */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${uid}-web`}>Nevyplňujte</label>
        <input id={`${uid}-web`} name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={err("consent")}
            className="mt-1 size-5 shrink-0 accent-[var(--color-accent)]"
          />
          <span className="text-[0.95rem] leading-snug">
            Souhlasím s{" "}
            <Link href="/obchodni-podminky-poukazy" target="_blank" className="font-medium text-primary underline underline-offset-4">
              obchodními podmínkami
            </Link>{" "}
            a beru na vědomí{" "}
            <Link href="/ochrana-osobnich-udaju" target="_blank" className="font-medium text-primary underline underline-offset-4">
              zpracování osobních údajů
            </Link>
            .
          </span>
        </label>
        <FieldError id={`${uid}-consent-err`} msg={errors.consent} />
      </div>

      <div className="rounded-xl border border-line bg-bg/60 p-5">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-muted">
            {count} × {formatCzk(VOUCHER_PRICE_CZK)}
          </span>
          <span className="font-display text-4xl font-bold" aria-live="polite">
            <span className="sr-only">Celkem </span>
            {formatCzk(orderTotal(count))}
          </span>
        </div>
        {serverError ? (
          <p id={`${uid}-server`} role="alert" className="mt-4 rounded-lg bg-route-zadar/15 px-4 py-3 text-sm font-medium text-ink">
            {serverError}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={status !== "idle"}
          className="mt-4 flex min-h-13 w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3.5 text-lg font-semibold text-accent-ink transition-colors duration-200 hover:bg-accent/85 disabled:cursor-wait disabled:opacity-70"
        >
          {status === "idle" ? "Objednat a zobrazit platbu" : "Odesílám…"}
        </button>
        <p className="mt-3 text-center text-sm text-muted">Platíte převodem nebo QR kódem. Poukaz přijde e-mailem do 24 hodin od přijetí platby.</p>
      </div>
    </form>
  );
}
