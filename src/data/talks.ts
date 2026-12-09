/**
 * Přednášky – tabulka na /prednasky a podstránky /prednasky/[slug].
 * Nový termín = nový objekt v poli `talks` (řazeno chronologicky).
 */
export type Talk = {
  /** Část URL: /prednasky/<slug> */
  slug: string;
  /** Začátek v místním čase, ISO 8601 s posunem (Europe/Prague). */
  start: string;
  /** Krátký název místa do tabulky, např. „KD Těmice“ */
  misto: string;
  /** Obec / město */
  obec: string;
  /** Celý název místa konání */
  nazevMista: string;
  /** Poštovní adresa místa konání */
  adresa: string;
  /** Odkaz na mapu */
  mapa: string;
  /** Očekávaná doba trvání v minutách */
  delkaMinut: number;
  vstupneKc: number;
  /** Jak se platí vstupné */
  platba: string;
  obcerstveni?: string;
  /** Plakát: náhled (obrázek) a PDF ke stažení, cesty v /public */
  plakat?: { obrazek: string; sirka: number; vyska: number; pdf: string; pdfVelikost: string };
};

export const talks: Talk[] = [
  {
    slug: "temice-2027-01-23",
    start: "2027-01-23T18:00:00+01:00",
    misto: "KD Těmice",
    obec: "Těmice u Kamenice nad Lipou",
    nazevMista: "Kulturní dům Těmice",
    adresa: "Těmice 126, 394 96 Těmice u Kamenice nad Lipou",
    mapa: "https://mapy.com/cs/zakladni?q=T%C4%9Bmice%20126%2C%20394%2096%20T%C4%9Bmice",
    delkaMinut: 90,
    vstupneKc: 100,
    platba: "v hotovosti nebo QR kódem na místě",
    obcerstveni: "zajištěno v místní hospodě",
    plakat: {
      obrazek: "/plakaty/plakat-temice-2027-01-23.jpg",
      sirka: 990,
      vyska: 1400,
      pdf: "/plakaty/plakat-temice-2027-01-23.pdf",
      pdfVelikost: "5 MB",
    },
  },
];

const TZ = "Europe/Prague";

/** „23. 1. 2027“ */
export function talkDate(t: Talk): string {
  return new Intl.DateTimeFormat("cs-CZ", { timeZone: TZ, day: "numeric", month: "numeric", year: "numeric" }).format(new Date(t.start));
}

/** „sobota 23. ledna 2027“ */
export function talkDateLong(t: Talk): string {
  return new Intl.DateTimeFormat("cs-CZ", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(t.start),
  );
}

/** „18:00“ */
export function talkTime(t: Talk): string {
  return new Intl.DateTimeFormat("cs-CZ", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(t.start));
}

export function getTalk(slug: string): Talk | undefined {
  return talks.find((t) => t.slug === slug);
}
