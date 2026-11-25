import type { Metadata } from "next";
import { MeyDivider } from "@meymatrix/ui";
import {
  MeyPowerCode,
  MeyPowerFaq,
  MeyPowerPageShell,
} from "@/components/MeyPowerChrome";
import {
  MeyPowerAdultsTeaser,
  MeyPowerCharterCrew,
  MeyPowerChanges,
  MeyPowerDoors,
  MeyPowerHero,
  MeyPowerOffers,
  MeyPowerProcess,
  MeyPowerStudio,
  MeyPowerVillains,
} from "@/components/sections";
import { CONTACT, HERO_CALL, HERO_JOURNEY, KIDS_FAQS, ORIGIN_STORY } from "@/lib/content";

export const metadata: Metadata = {
  title: {
    absolute: "MeyPower Academy — Superhero life coaching for kids 7–14 in Bellville",
  },
  description:
    "One-to-one superhero life coaching for kids 7–14 in Bellville, Cape Town. Help your child find their superpower — passion plus strengths — and practise using it. Parent-first. Four-session Origin Story. Paid Hero's Call, R350.",
  keywords: [
    "life coaching for kids Bellville",
    "superhero coaching kids Cape Town",
    "kids confidence coaching Bellville",
    "parent child coaching Cape Town",
    "adult life coaching Bellville",
    "MeyPower Academy",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "MeyPower Academy",
    title: "MeyPower Academy — Every kid has a superpower.",
    description:
      "Superhero life coaching for kids 7–14 in Bellville. One-to-one, parent-first, four sessions. Adults 18–45 welcome too.",
    url: "https://meypower.meyempire.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "MeyPower Academy — Every kid has a superpower.",
    description: "Superhero life coaching for kids 7–14 in Bellville. Adults 18–45 welcome too.",
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfessionalService",
      "@id": "https://meypower.meyempire.com/#practice",
      name: "MeyPower Academy",
      url: "https://meypower.meyempire.com",
      email: CONTACT.email,
      description:
        "Superhero life coaching for kids 7–14 and adults 18–45 in Bellville, Cape Town. One-to-one coaching built around passion, strengths and real-world practice.",
      areaServed: {
        "@type": "City",
        name: "Bellville",
        containedInPlace: { "@type": "City", name: "Cape Town" },
      },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Bellville",
        addressRegion: "Western Cape",
        addressCountry: "ZA",
      },
      priceRange: "R350–R3,200",
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "MeyPower Academy coaching",
        itemListElement: [
          {
            "@type": "Offer",
            name: HERO_CALL.name,
            description: "30-minute online discovery call. Credited toward a package within 7 days.",
            price: HERO_CALL.price,
            priceCurrency: "ZAR",
          },
          {
            "@type": "Offer",
            name: ORIGIN_STORY.name,
            description: "Four-session coaching package for kids 7–14 with parent intake and debrief.",
            price: ORIGIN_STORY.price,
            priceCurrency: "ZAR",
          },
          {
            "@type": "Offer",
            name: HERO_JOURNEY.name,
            description: "Four-session coaching package for adults 18–45 with a 30-day plan.",
            price: HERO_JOURNEY.price,
            priceCurrency: "ZAR",
          },
        ],
      },
    },
    {
      "@type": "Service",
      name: "Superhero life coaching for kids 7–14",
      serviceType: "Life coaching for children",
      provider: { "@id": "https://meypower.meyempire.com/#practice" },
      areaServed: { "@type": "City", name: "Bellville" },
      offers: {
        "@type": "Offer",
        name: ORIGIN_STORY.name,
        price: ORIGIN_STORY.price,
        priceCurrency: "ZAR",
      },
    },
    {
      "@type": "Service",
      name: "Life coaching for adults 18–45",
      serviceType: "Life coaching for adults",
      provider: { "@id": "https://meypower.meyempire.com/#practice" },
      areaServed: { "@type": "City", name: "Bellville" },
      offers: {
        "@type": "Offer",
        name: HERO_JOURNEY.name,
        price: HERO_JOURNEY.price,
        priceCurrency: "ZAR",
      },
    },
    {
      "@type": "FAQPage",
      "@id": "https://meypower.meyempire.com/#faq",
      mainEntity: KIDS_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ],
};

export default function MeyPowerAcademy() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <MeyPowerPageShell>
        <MeyPowerHero />
        <MeyDivider element="lightning" />
        <MeyPowerDoors />
        <MeyDivider element="lightning" />
        <MeyPowerVillains />
        <MeyDivider element="lightning" />
        <MeyPowerCode />
        <MeyDivider element="lightning" />
        <MeyPowerOffers />
        <MeyDivider element="lightning" />
        <MeyPowerProcess />
        <MeyDivider element="lightning" />
        <MeyPowerChanges />
        <MeyDivider element="lightning" />
        <MeyPowerCharterCrew />
        <MeyDivider element="lightning" />
        <MeyPowerAdultsTeaser />
        <MeyDivider element="lightning" />
        <MeyPowerStudio />
        <MeyDivider element="lightning" />
        <MeyPowerFaq faqs={KIDS_FAQS} id="faq" />
      </MeyPowerPageShell>
    </>
  );
}
