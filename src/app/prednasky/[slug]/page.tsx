import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTalk, talkDate, talkDateLong, talkTime, talks } from "@/data/talks";

const TITLE = "Na kole nejen do Kundy";
const SUBTITLE = "Zugspitze · Zadar · Benátky · Kunda";
const SPEAKERS = "Lukáš Záruba & Pavel Prchal";
const DESCRIPTION =
  "Povíme vám, jak jsme s cyklistikou začínali, a hlavně odvyprávíme ty nejkvětnatější historky z našich cest – od Zugspitze přes Zadar a Benátky až do estonské Kundy.";

export function generateStaticParams() {
  return talks.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/prednasky/[slug]">): Promise<Metadata> {
  const talk = getTalk((await params).slug);
  if (!talk) return {};
  const title = `${TITLE} – ${talkDate(talk)}, ${talk.misto}`;
  const description = `Cestovatelská přednáška Cyklohomeless ${talkDateLong(talk)} v ${talkTime(talk)}, ${talk.nazevMista}. ${DESCRIPTION}`;
  return {
    title,
    description,
    alternates: { canonical: `/prednasky/${talk.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `/prednasky/${talk.slug}`,
      ...(talk.plakat ? { images: [{ url: talk.plakat.obrazek, width: talk.plakat.sirka, height: talk.plakat.vyska, alt: `Plakát přednášky ${TITLE}` }] } : {}),
    },
  };
}

export default async function TalkPage({ params }: PageProps<"/prednasky/[slug]">) {
  const talk = getTalk((await params).slug);
  if (!talk) notFound();

  const end = new Date(new Date(talk.start).getTime() + talk.delkaMinut * 60_000);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `${TITLE} – cestovatelská přednáška Cyklohomeless`,
    description: DESCRIPTION,
    startDate: talk.start,
    endDate: end.toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: talk.nazevMista, address: talk.adresa },
    ...(talk.plakat ? { image: [`https://cyklohomeless.cz${talk.plakat.obrazek}`] } : {}),
    offers: { "@type": "Offer", price: talk.vstupneKc, priceCurrency: "CZK", availability: "https://schema.org/InStock" },
    performer: [
      { "@type": "Person", name: "Lukáš Záruba" },
      { "@type": "Person", name: "Pavel Prchal" },
    ],
    organizer: { "@type": "Organization", name: "Cyklohomeless", url: "https://cyklohomeless.cz" },
  };

  const info: { k: string; v: React.ReactNode }[] = [
    {
      k: "Kdy",
      v: (
        <>
          <span className="first-letter:uppercase">{talkDateLong(talk)}</span>, {talkTime(talk)}
        </>
      ),
    },
    {
      k: "Místo konání",
      v: (
        <>
          {talk.nazevMista}
          <span className="block text-muted">{talk.adresa}</span>
          <a href={talk.mapa} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
            Zobrazit na mapě
            <span className="sr-only"> (otevře se v novém okně)</span>
          </a>
        </>
      ),
    },
    { k: "Očekávaná doba trvání", v: `${talk.delkaMinut} minut` },
    {
      k: "Vstupné",
      v: (
        <>
          {talk.vstupneKc} Kč, {talk.platba}
          <span className="mt-1 block text-muted">
            Máte{" "}
            <Link href="/poukaz" className="font-medium text-primary underline-offset-4 hover:underline">
              dárkový poukaz
            </Link>
            ? Stačí ho ukázat u vstupu.
          </span>
        </>
      ),
    },
    ...(talk.obcerstveni ? [{ k: "Občerstvení", v: talk.obcerstveni.charAt(0).toUpperCase() + talk.obcerstveni.slice(1) }] : []),
  ];

  return (
    <article className="mx-auto max-w-6xl px-4 pt-28 pb-20 sm:px-6 lg:pt-32 lg:pb-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Link href="/prednasky" className="inline-flex min-h-11 items-center text-muted underline-offset-4 hover:text-ink hover:underline">
        <span aria-hidden="true">←&nbsp;</span>Všechny přednášky
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14">
        <div>
          <p className="text-xs font-semibold tracking-[0.24em] text-accent uppercase">Cestovatelská přednáška</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase sm:text-6xl">{TITLE}</h1>
          <p className="mt-3 text-lg text-muted">{SUBTITLE}</p>
          <p className="mt-1 text-lg">{SPEAKERS}</p>
          <p className="mt-5 max-w-[60ch] text-lg leading-relaxed">{DESCRIPTION}</p>

          <p className="mt-8 font-display text-4xl font-bold text-accent sm:text-5xl">
            {talkDate(talk)} <span className="text-muted">|</span> {talkTime(talk)}
          </p>
          <p className="mt-1 font-display text-3xl font-bold uppercase">{talk.misto}</p>
          <p className="text-lg text-muted">{talk.obec}</p>

          <dl className="mt-8 divide-y divide-line/50 rounded-xl border border-line/50 bg-surface">
            {info.map((row) => (
              <div key={row.k} className="grid gap-1 px-5 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
                <dt className="font-medium text-muted">{row.k}</dt>
                <dd>{row.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {talk.plakat ? (
          <figure>
            <a href={talk.plakat.pdf} target="_blank" rel="noopener" className="group block overflow-hidden rounded-xl ring-1 ring-line/60">
              <Image
                src={talk.plakat.obrazek}
                alt={`Plakát: ${TITLE} – ${SUBTITLE}. ${SPEAKERS}, ${talkDate(talk)} v ${talkTime(talk)}, ${talk.misto}, vstup ${talk.vstupneKc} Kč.`}
                width={talk.plakat.sirka}
                height={talk.plakat.vyska}
                sizes="(max-width: 1024px) 92vw, 460px"
                priority
                className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.01]"
              />
            </a>
            <figcaption className="mt-3">
              <a
                href={talk.plakat.pdf}
                download
                className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" />
                </svg>
                Stáhnout plakát (PDF, {talk.plakat.pdfVelikost})
              </a>
            </figcaption>
          </figure>
        ) : null}
      </div>
    </article>
  );
}
