import type { Metadata } from "next";
import { ORDER_EXPIRY_DAYS, SELLER } from "@/config/poukaz";

export const metadata: Metadata = {
  title: "Ochrana osobních údajů",
  description: "Jak zpracováváme osobní údaje při prodeji dárkových poukazů Cyklohomeless.",
  alternates: { canonical: "/ochrana-osobnich-udaju" },
};


export default function PrivacyPage() {
  return (
    <article className="legal mx-auto max-w-3xl px-4 pt-28 pb-20 sm:px-6 lg:pt-32 lg:pb-28">
      <h1 className="font-display text-5xl font-bold uppercase">Ochrana osobních údajů</h1>
      <p className="mt-3 text-lg text-muted">při objednávce dárkových poukazů</p>

      <h2>Kdo údaje zpracovává</h2>
      <p>
        Správcem je {SELLER.name}, IČO {SELLER.ico}, se sídlem {SELLER.address}, e-mail{" "}
        <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a>.
      </p>

      <h2>Jaké údaje ukládáme</h2>
      <ul>
        <li>jméno a příjmení kupujícího a jeho e-mail,</li>
        <li>jména obdarovaných (otisknou se na poukazy),</li>
        <li>věnování ke každému poukazu, pokud ho vyplníte,</li>
        <li>údaje o objednávce: počet poukazů, částka, variabilní symbol, datum objednávky a zaplacení, kódy poukazů a jejich použití.</li>
      </ul>
      <p>
        Platební údaje (číslo vašeho účtu) neukládáme na webu – vidíme je jen na výpisu z vlastního bankovního účtu. Pokud požádáte o vrácení
        peněz, použijeme číslo účtu z vaší žádosti jen k odeslání platby.
      </p>

      <h2>Proč</h2>
      <ul>
        <li>
          <strong>Plnění smlouvy</strong> (čl. 6 odst. 1 písm. b) GDPR): abychom mohli objednávku spárovat s platbou, vystavit poukazy na
          správná jména, poslat je e-mailem a u vstupu ověřit, že poukaz platí a nebyl použit.
        </li>
        <li>
          <strong>Právní povinnost</strong> (čl. 6 odst. 1 písm. c) GDPR): evidence příjmů pro daňové účely.
        </li>
      </ul>
      <p>Údaje nepoužíváme k marketingu a neposíláme vám newslettery.</p>

      <h2>Jak dlouho</h2>
      <ul>
        <li>Nezaplacené objednávky propadají po {ORDER_EXPIRY_DAYS} dnech a mažeme je nejpozději do 30 dnů od propadnutí.</li>
        <li>
          Zaplacené objednávky uchováváme po dobu platnosti poukazů a dále jen v rozsahu a po dobu, kterou ukládají daňové předpisy (doklady
          o příjmech zpravidla 3 roky od konce zdaňovacího období, v případě prodloužení lhůty déle). Jména obdarovaných a věnování
          smažeme do 3 měsíců po skončení platnosti poukazů.
        </li>
      </ul>

      <h2>Kdo k údajům má přístup</h2>
      <p>
        Jen my dva (Lukáš a Pavel). Web běží na infrastruktuře Cloudflare, Inc. (hosting, databáze a odesílání e-mailů), která údaje
        zpracovává jako zpracovatel podle smlouvy o zpracování osobních údajů; přenos mimo EU je zajištěn standardními smluvními doložkami.
      </p>

      <h2>Vaše práva</h2>
      <p>
        Máte právo na přístup k údajům, jejich opravu nebo výmaz, omezení zpracování, přenositelnost a právo vznést námitku. Stačí napsat na{" "}
        <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a>. Pokud se domníváte, že údaje zpracováváme v rozporu s předpisy, můžete se
        obrátit na Úřad pro ochranu osobních údajů (www.uoou.cz).
      </p>

      <h2>Cookies</h2>
      <p>
        Web nepoužívá reklamní ani analytické cookies. Do prohlížeče si ukládáme jen informaci, že jste zavřeli lištu s vánoční akcí
        (localStorage), aby se vám neukazovala znovu.
      </p>
    </article>
  );
}
