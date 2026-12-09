import type { Metadata } from "next";
import Link from "next/link";
import { ORDER_EXPIRY_DAYS, SELLER, VOUCHER_PRICE_CZK, VOUCHER_VALIDITY_TEXT, accountDisplay } from "@/config/poukaz";

export const metadata: Metadata = {
  title: "Obchodní podmínky – dárkové poukazy",
  description: "Obchodní podmínky prodeje dárkových poukazů na cestovatelské přednášky Cyklohomeless.",
  alternates: { canonical: "/obchodni-podminky-poukazy" },
};

// Údaje prodávajícího jsou v config/poukaz.ts → SELLER.

export default function TermsPage() {
  return (
    <article className="legal mx-auto max-w-3xl px-4 pt-28 pb-20 sm:px-6 lg:pt-32 lg:pb-28">
      <h1 className="font-display text-5xl font-bold uppercase">Obchodní podmínky</h1>
      <p className="mt-3 text-lg text-muted">pro prodej dárkových poukazů na cestovatelské přednášky Cyklohomeless</p>

      <h2>1. Prodávající</h2>
      <p>
        {SELLER.name}, IČO {SELLER.ico}, se sídlem {SELLER.address}
        <br />
        E-mail: <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a>, web: cyklohomeless.cz
        <br />
        (dále jen „prodávající“). Kupujícím je osoba, která poukaz objedná přes formulář na webu cyklohomeless.cz/poukaz.
      </p>

      <h2>2. Předmět a cena</h2>
      <p>
        Dárkový poukaz opravňuje jednu osobu ke vstupu na jednu cestovatelskou přednášku Cyklohomeless. Cena jednoho poukazu ve vánoční
        akci je {VOUCHER_PRICE_CZK} Kč. Prodávající není plátcem DPH, cena je konečná. Na jednom poukazu je jméno jednoho obdarovaného; při objednávce
        více poukazů vznikne pro každé jméno samostatný poukaz s vlastním kódem.
      </p>

      <h2>3. Objednávka a uzavření smlouvy</h2>
      <p>
        Odesláním formuláře kupující závazně objednává poukazy. Smlouva je uzavřena v okamžiku, kdy prodávající objednávku potvrdí e-mailem
        s platebními údaji. Kupující odpovídá za správnost zadaného e-mailu a jmen obdarovaných.
      </p>

      <h2>4. Platba</h2>
      <p>
        Cena se platí bankovním převodem na účet {accountDisplay()} (případně přes QR Platbu) s variabilním symbolem uvedeným v potvrzení
        objednávky. Pokud platba nedorazí do {ORDER_EXPIRY_DAYS} dnů od objednávky, objednávka propadá a smlouva zaniká.
      </p>

      <h2>5. Doručení poukazu</h2>
      <p>
        Poukazy zasíláme e-mailem ve formátu PDF do 24 hodin od přijetí platby na náš účet (platby párujeme ručně, poukaz proto nepřijde
        okamžitě po zaplacení). Každý poukaz má i webovou verzi, kterou lze vytisknout nebo přeposlat.
      </p>

      <h2>6. Platnost a uplatnění</h2>
      <p>
        Poukaz platí {VOUCHER_VALIDITY_TEXT}. Uplatňuje se u vstupu předložením poukazu (vytištěného nebo v mobilu); prodávající ověří QR kód
        a poukaz označí jako použitý. Každý poukaz lze použít jen jednou. Termíny přednášek zveřejňujeme na{" "}
        <Link href="/prednasky">cyklohomeless.cz/prednasky</Link>. Vstup na poukaz je možný do naplnění kapacity sálu, proto doporučujeme přijít s předstihem.
      </p>

      <h2>7. Když se přednáška nekoná</h2>
      <p>
        Pokud se přednáška v daném městě nebo termínu neuskuteční (např. zrušení, změna termínu), poukaz zůstává v platnosti a lze jej
        uplatnit na kteroukoli jinou naši přednášku v době jeho platnosti.
      </p>

      <h2>8. Vrácení peněz, když nevyhovuje žádný termín ani místo</h2>
      <p>
        Pokud držiteli poukazu nebude vyhovovat žádný z termínů ani míst našich přednášek, může požádat o vrácení zaplacené ceny. Stačí
        napsat na <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a> nejpozději do konce platnosti poukazu, uvést kód poukazu
        a číslo účtu pro vrácení peněz. O vrácení může požádat kupující i obdarovaný. Vrátit lze jen poukaz, který ještě nebyl použit; vrácením
        peněz se poukaz zneplatní. Cenu poukazu ({VOUCHER_PRICE_CZK} Kč) pošleme převodem do 14 dnů od žádosti.
      </p>
      <p>Jinak poukaz nelze vyměnit za hotovost. Nevyužitý poukaz, o jehož vrácení nikdo nepožádal, po skončení platnosti propadá.</p>

      <h2>9. Odstoupení od smlouvy</h2>
      <p>
        Poukaz je vstupenkou na akci pro volný čas konanou v určeném období. Podle § 1837 písm. j) zákona č. 89/2012 Sb., občanský zákoník,
        proto spotřebitel nemůže od smlouvy odstoupit ve lhůtě 14 dnů, jak je jinak u smluv uzavřených na dálku obvyklé. Tím není dotčena
        možnost požádat o vrácení peněz podle čl. 8.
      </p>

      <h2>10. Reklamace a kontakt</h2>
      <p>
        Pokud poukaz nedorazí, obsahuje chybu (např. překlep ve jméně) nebo nejde uplatnit, napište nám na{" "}
        <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a>. Reklamaci vyřídíme bez zbytečného odkladu, nejpozději do 30 dnů – zpravidla
        vystavením opraveného poukazu. Mimosoudní řešení spotřebitelských sporů zajišťuje Česká obchodní inspekce (www.coi.cz).
      </p>

      <h2>11. Osobní údaje</h2>
      <p>
        Zpracování osobních údajů popisuje stránka <Link href="/ochrana-osobnich-udaju">Ochrana osobních údajů</Link>.
      </p>

      <h2>12. Závěrečná ustanovení</h2>
      <p>
        Vztahy neupravené těmito podmínkami se řídí právním řádem České republiky, zejména občanským zákoníkem. Podmínky jsou účinné od 9. 12.
        2026.
      </p>
    </article>
  );
}
