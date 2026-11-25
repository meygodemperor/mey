import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import SectionHead from "@/components/SectionHead";
import FestivalHero from "@/components/festival/FestivalHero";
import GroundsMap from "@/components/festival/GroundsMap";
import {
  Closing,
  ComingLater,
  CosplayComps,
  Faq,
  Games,
  Practical,
  Stage,
  Tickets,
  WhatsOn,
} from "@/components/festival/FestivalSections";
import { FESTIVAL, FESTIVAL_DAY, festivalDayLabel } from "@/lib/festival";
import { SITE } from "@/lib/site";

const TITLE = "Superhero Festival — 30 January 2027, Bellville";
const DESCRIPTION =
  "Cosplay, card games, comics, food and talks at Bellville Athletics Stadium. Saturday 30 January 2027, 10:00 to 18:00. Last Saturday of every month.";

export const metadata: Metadata = {
  title: "Superhero Festival",
  description: DESCRIPTION,
  alternates: { canonical: "/festival" },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: SITE.locale,
    url: `${SITE.url}/festival`,
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

const eventSchema = {
  "@context": "https://schema.org",
  "@type": "Festival",
  name: FESTIVAL.name,
  startDate: FESTIVAL.start,
  endDate: FESTIVAL.end,
  doorTime: FESTIVAL.doors,
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  location: {
    "@type": "Place",
    name: FESTIVAL.venue.label,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Carl Cronje Drive",
      addressLocality: "Bellville, Cape Town",
      postalCode: "7530",
      addressCountry: "ZA",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: FESTIVAL.venue.lat,
      longitude: FESTIVAL.venue.lon,
    },
  },
  organizer: { "@type": "Organization", name: SITE.name, url: SITE.url },
  url: FESTIVAL.url,
  image: `${SITE.url}/opengraph-image`,
  description: `${FESTIVAL.mission} Cosplay, games, comics, food and talks at ${FESTIVAL.venue.label}.`,
  // `offers` stays out until the ticket has a price and a platform: an Offer
  // without a price is worse than no Offer at all.
};

export default function FestivalPage() {
  return (
    <>
      <MeyPageChrome />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema) }}
      />

      <FestivalHero />
      <WhatsOn />
      <CosplayComps />
      <Games />
      <Stage />
      <ComingLater />

      <section id="grounds" className="av-section av-night border-y-[3px] border-av-ink" aria-labelledby="grounds-title">
        <div className="av-container">
          <SectionHead
            kicker="Where"
            id="grounds-title"
            title={
              <>
                Bellville Athletics <em>Stadium.</em>
              </>
            }
            lede={`${FESTIVAL.venue.address}. ${festivalDayLabel()}, ${FESTIVAL_DAY.range}.`}
          />
          <GroundsMap />
        </div>
      </section>

      <Tickets />
      <Practical />
      <Faq />
      <Closing />
    </>
  );
}
