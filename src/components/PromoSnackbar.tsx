"use client";

import SmartLink from "@/components/SmartLink";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { CHRISTMAS_PROMO_END, REGULAR_PRICE_CZK, VOUCHER_PRICE_CZK, promoActive } from "@/config/poukaz";

/** Po zavření se lišta už neukáže (do konce akce). Klíč obsahuje konec akce → další akce ukáže znovu. */
const STORAGE_KEY = `ch-promo-xmas:${CHRISTMAS_PROMO_END}`;

function wasDismissed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false; // Safari v soukromém režimu, zakázané úložiště…
  }
}

function rememberDismiss() {
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // nevadí – lišta se jen ukáže znovu při dalším načtení
  }
}

const noopSubscribe = () => () => {};

/**
 * Lišta „Vánoční akce“ vpravo dole – převzato z bytep.cz (components/Aktuality.tsx):
 * stejná pozice, svislá linka vlevo, štítek nad textem, zavírací tlačítko 44 px,
 * animace toast-in / toast-out. Barvy a písmo podle cyklohomeless.
 */
export default function PromoSnackbar() {
  const pathname = usePathname();
  const hidden = pathname.startsWith("/admin") || pathname.startsWith("/poukaz");
  // Na serveru vždy „ne“, v prohlížeči podle data a localStorage → žádný hydration mismatch.
  const eligible = useSyncExternalStore(
    noopSubscribe,
    () => promoActive() && !wasDismissed(),
    () => false,
  );
  const [state, setState] = useState<"shown" | "leaving" | "hidden">("shown");

  if (hidden || state === "hidden" || (!eligible && state !== "leaving")) return null;

  const close = () => {
    rememberDismiss();
    setState("leaving");
  };

  return (
    <section
      aria-label="Vánoční akce"
      className="pointer-events-none fixed inset-x-4 bottom-4 flex justify-end sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[25rem]"
      style={{ zIndex: "var(--z-toast)" }}
    >
      <div
        role="status"
        className={`${state === "leaving" ? "animate-toast-out" : "animate-toast-in"} pointer-events-auto relative w-full overflow-hidden rounded-xl bg-surface text-ink shadow-[0_18px_40px_-16px_rgb(0_0_0/0.75)] ring-1 ring-line`}
        style={{ animationDelay: state === "leaving" ? undefined : "400ms" }}
        onAnimationEnd={(e) => {
          if (e.animationName === "toast-out") setState("hidden");
        }}
      >
        {/* svislá linka jako na bytep – tady ve žluté „plánované trase“ */}
        <div className="absolute inset-y-0 left-0 w-1 bg-accent" aria-hidden="true" />
        <div className="py-4 pr-14 pl-6">
          <h2 className="font-display text-2xl leading-tight font-bold text-accent uppercase">Vánoční akce</h2>
          <p className="mt-1.5 text-[0.95rem] leading-snug text-muted">
            Spustili jsme prodej dárkových poukazů na naši přednášku za zvýhodněných{" "}
            <strong className="font-semibold text-ink">{VOUCHER_PRICE_CZK} Kč</strong> – běžné vstupné bude {REGULAR_PRICE_CZK} Kč.{" "}
            <span className="text-ink">Darujte zážitek pod stromeček!</span>
          </p>
          <SmartLink
            href="/#poukaz"
            onClick={close}
            className="mt-3.5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-semibold text-accent-ink transition-colors duration-200 hover:bg-accent/85"
          >
            Koupit poukaz
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </SmartLink>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Zavřít vánoční akci"
          className="absolute top-1.5 right-1.5 flex size-11 items-center justify-center rounded-lg text-muted transition-colors duration-200 hover:bg-raised hover:text-ink"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </section>
  );
}
