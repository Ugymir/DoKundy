"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

async function post(url: string, body?: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, data };
}

const btn = {
  primary:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-semibold text-accent-ink transition-colors duration-200 hover:bg-accent/85 disabled:cursor-wait disabled:opacity-60",
  ghost:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line px-4 py-2.5 font-medium text-ink transition-colors duration-200 hover:bg-raised disabled:cursor-wait disabled:opacity-60",
  danger:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-route-zadar px-4 py-2.5 font-semibold text-accent-ink transition-colors duration-200 hover:bg-route-zadar/85 disabled:cursor-wait disabled:opacity-60",
  dangerGhost:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-route-zadar/50 px-4 py-2.5 font-medium text-route-zadar transition-colors duration-200 hover:bg-route-zadar/10 disabled:cursor-wait disabled:opacity-60",
};

// ---------- přihlášení ----------

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-6 max-w-sm space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const { ok, data } = await post("/api/admin/login", { password }).catch(() => ({ ok: false, data: { error: "Server neodpovídá." } }));
        setBusy(false);
        if (!ok) {
          setError(String(data.error ?? "Přihlášení se nepovedlo."));
          return;
        }
        router.refresh();
      }}
    >
      <div>
        <label htmlFor="admin-pass" className="font-medium">
          Heslo
        </label>
        <input
          id="admin-pass"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "admin-pass-err" : undefined}
          className="mt-1.5 block w-full rounded-lg border border-line bg-bg px-4 py-3 text-base focus:border-primary focus:outline-none"
        />
        {error ? (
          <p id="admin-pass-err" role="alert" className="mt-1.5 text-sm font-medium text-route-zadar">
            {error}
          </p>
        ) : null}
      </div>
      <button type="submit" disabled={busy} className={btn.primary}>
        {busy ? "Přihlašuji…" : "Přihlásit"}
      </button>
    </form>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="text-sm text-muted underline underline-offset-4 hover:text-ink"
      onClick={async () => {
        await post("/api/admin/logout").catch(() => null);
        router.refresh();
      }}
    >
      Odhlásit
    </button>
  );
}

// ---------- akce s potvrzením přímo v kartě (žádné window.confirm) ----------

type ConfirmAction = {
  label: string;
  confirmText: string;
  confirmLabel: string;
  variant: keyof typeof btn;
  confirmVariant: keyof typeof btn;
  run: () => Promise<{ ok: boolean; data: Record<string, unknown> }>;
  success?: string;
};

export function ConfirmButton({ action }: { action: ConfirmAction }) {
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "confirm" | "busy">("idle");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [, startTransition] = useTransition();

  if (step === "idle") {
    return (
      <div className="flex flex-col items-start gap-2">
        <button type="button" className={btn[action.variant]} onClick={() => (setMsg(null), setStep("confirm"))}>
          {action.label}
        </button>
        {msg ? (
          <p role={msg.kind === "err" ? "alert" : "status"} className={`text-sm font-medium ${msg.kind === "err" ? "text-route-zadar" : "text-route-benatky"}`}>
            {msg.text}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="w-full rounded-lg border border-line bg-bg/70 p-3" role="group" aria-label={action.label}>
      <p className="text-sm">{action.confirmText}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          autoFocus
          disabled={step === "busy"}
          className={btn[action.confirmVariant]}
          onClick={async () => {
            setStep("busy");
            const res = await action.run().catch(() => ({ ok: false, data: { error: "Server neodpovídá." } }));
            setStep("idle");
            setMsg(res.ok ? { kind: "ok", text: action.success ?? "Hotovo." } : { kind: "err", text: String(res.data.error ?? "Akce se nepovedla.") });
            startTransition(() => router.refresh());
          }}
        >
          {step === "busy" ? "Pracuji…" : action.confirmLabel}
        </button>
        <button type="button" disabled={step === "busy"} className={btn.ghost} onClick={() => setStep("idle")}>
          Zpět
        </button>
      </div>
    </div>
  );
}

export function OrderActions({
  id,
  vs,
  amount,
  state,
  sent,
  count,
}: {
  id: number;
  vs: string;
  amount: string;
  state: "pending" | "paid" | "expired";
  sent: boolean;
  count: number;
}) {
  const call = (action: string) => post(`/api/admin/objednavky/${id}`, { action });
  return (
    <div className="flex flex-wrap items-start gap-3">
      {state !== "paid" ? (
        <ConfirmButton
          action={{
            label: "Potvrdit platbu",
            confirmText:
              state === "expired"
                ? `Objednávka už propadla. Opravdu dorazilo ${amount} s VS ${vs}? Potvrzením se vygenerují poukazy a odešlou zákazníkovi.`
                : `Dorazilo ${amount} s VS ${vs}? Potvrzením se vygeneruje ${count} ${count === 1 ? "poukaz" : count < 5 ? "poukazy" : "poukazů"} a hned se odešlou e-mailem.`,
            confirmLabel: "Ano, platba dorazila",
            variant: "primary",
            confirmVariant: "primary",
            run: () => call("confirm"),
            success: "Zaplaceno, poukazy odeslány.",
          }}
        />
      ) : (
        <ConfirmButton
          action={{
            label: sent ? "Odeslat znovu" : "Odeslat poukazy",
            confirmText: "Poukazy (PDF) se znovu vygenerují a pošlou na e-mail kupujícího.",
            confirmLabel: "Odeslat",
            variant: sent ? "ghost" : "primary",
            confirmVariant: "primary",
            run: () => call("resend"),
            success: "Poukazy odeslány.",
          }}
        />
      )}
      <ConfirmButton
        action={{
          label: "Smazat",
          confirmText:
            state === "paid"
              ? `Smazat ZAPLACENOU objednávku (VS ${vs})? Smažou se i poukazy a přestanou platit. Nejde vrátit.`
              : `Smazat objednávku VS ${vs}? Nejde vrátit.`,
          confirmLabel: "Smazat",
          variant: "dangerGhost",
          confirmVariant: "danger",
          run: () => call("delete"),
        }}
      />
    </div>
  );
}

export function DeleteExpiredButton({ count }: { count: number }) {
  return (
    <ConfirmButton
      action={{
        label: `Smazat propadlé objednávky (${count})`,
        confirmText: `Smazat všech ${count} propadlých (nezaplacených) objednávek? Nejde vrátit.`,
        confirmLabel: "Smazat vše",
        variant: "dangerGhost",
        confirmVariant: "danger",
        run: () => post("/api/admin/propadle"),
        success: "Propadlé objednávky smazány.",
      }}
    />
  );
}

// ---------- kontrola poukazu u vstupu ----------

export function CodeLookup({ initial = "", autoFocus = false }: { initial?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState(initial);
  return (
    <form
      role="search"
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const c = code.trim();
        if (c) router.push(`/admin/poukaz/${encodeURIComponent(c.toUpperCase())}`);
      }}
    >
      <label htmlFor="code-lookup" className="sr-only">
        Kód poukazu
      </label>
      <input
        id="code-lookup"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="CH-XXXX-XX"
        autoFocus={autoFocus}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        className="block w-full min-w-0 rounded-lg border border-line bg-bg px-4 py-3 font-mono text-lg uppercase tracking-wider focus:border-primary focus:outline-none"
      />
      <button type="submit" className={btn.primary}>
        Ověřit
      </button>
    </form>
  );
}

/** Přepínač použitý / nepoužitý. Výchozí stav je nepoužitý; přepnutí se hned uloží. */
export function VoucherUseToggle({ code, used }: { code: string; used: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(used);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();
  const toggle = async () => {
    const next = !on;
    setBusy(true);
    setError("");
    setOn(next);
    const res = await post(`/api/admin/poukazy/${encodeURIComponent(code)}`, { action: next ? "use" : "unuse" }).catch(() => ({
      ok: false,
      data: { error: "Server neodpovídá." },
    }));
    setBusy(false);
    if (!res.ok) {
      setOn(!next);
      setError(String(res.data.error ?? "Nepovedlo se uložit."));
    }
    startTransition(() => router.refresh());
  };
  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        disabled={busy}
        onClick={toggle}
        className={`flex min-h-20 w-full items-center justify-between gap-4 rounded-2xl border-2 px-5 py-4 text-left transition-colors duration-200 disabled:cursor-wait ${
          on ? "border-route-zadar bg-route-zadar/15" : "border-route-benatky bg-route-benatky/15"
        }`}
      >
        <span>
          <span className={`block font-display text-3xl font-bold uppercase ${on ? "text-route-zadar" : "text-route-benatky"}`}>
            {on ? "Použitý" : "Nepoužitý"}
          </span>
          <span className="block text-sm text-muted">{busy ? "Ukládám…" : on ? "Klepnutím vrátíte jako nepoužitý" : "Klepnutím označíte jako použitý"}</span>
        </span>
        <span aria-hidden="true" className={`relative h-10 w-18 shrink-0 rounded-full transition-colors duration-200 ${on ? "bg-route-zadar" : "bg-line"}`}>
          <span
            className={`absolute top-1 left-1 size-8 rounded-full bg-white shadow transition-transform duration-200 ${on ? "translate-x-8" : "translate-x-0"}`}
          />
        </span>
      </button>
      {error ? (
        <p role="alert" className="mt-3 text-base font-semibold text-route-zadar">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** V záložce Uplatněné: vrátí poukaz jako neuplatněný (např. omylem naskenovaný). Dvoukrokové potvrzení. */
export function VoucherUnuseButton({ code }: { code: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();
  const run = async () => {
    setBusy(true);
    setError("");
    const res = await post(`/api/admin/poukazy/${encodeURIComponent(code)}`, { action: "unuse" }).catch(() => ({
      ok: false,
      data: { error: "Server neodpovídá." },
    }));
    setBusy(false);
    if (!res.ok) {
      setError(String(res.data.error ?? "Nepovedlo se uložit."));
      return;
    }
    setConfirming(false);
    startTransition(() => router.refresh());
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {confirming ? (
        <>
          <span className="text-sm">Vrátit {code} mezi neuplatněné?</span>
          <button
            type="button"
            onClick={run}
            disabled={busy}
            className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-accent-ink disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? "Ukládám…" : "Ano, vrátit"}
          </button>
          <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="inline-flex min-h-11 items-center px-3 text-muted hover:text-ink">
            Zrušit
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="inline-flex min-h-11 items-center rounded-lg border border-line px-4 text-sm font-medium hover:bg-raised"
        >
          Vrátit jako neuplatněný
        </button>
      )}
      {error ? (
        <p role="alert" className="w-full text-sm font-semibold text-route-zadar">
          {error}
        </p>
      ) : null}
    </div>
  );
}
