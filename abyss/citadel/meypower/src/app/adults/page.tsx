import type { Metadata } from "next";
import { MeyDivider } from "@meymatrix/ui";
import { MeyPowerCode, MeyPowerFaq, MeyPowerPageShell } from "@/components/MeyPowerChrome";
import {
  MeyPowerAdultChanges,
  MeyPowerAdultHero,
  MeyPowerAdultJourney,
  MeyPowerAdultKidsDoor,
  MeyPowerAdultQuote,
  MeyPowerAdultVillains,
} from "@/components/MeyPowerAdult";
import { ADULT_FAQS, HERO_CALL, HERO_JOURNEY } from "@/lib/content";

export const metadata: Metadata = {
  title: "Life coaching for adults 18–45",
  description:
    "One-to-one life coaching for adults 18–45 in Bellville and online. Burnout, purpose, confidence and the next step. Four sessions, a 30-day plan, and a paid Hero's Call to start.",
  keywords: [
    "life coaching adults Cape Town",
    "burnout coaching Bellville",
    "purpose coaching Cape Town",
    "adult life coaching Bellville",
    "career direction coaching Cape Town",
    "MeyPower Academy adults",
  ],
  alternates: { canonical: "/adults" },
  openGraph: {
    type: "website",
    siteName: "MeyPower Academy",
    title: "Life coaching for adults 18–45 — MeyPower Academy",
    description:
      "You don't need a new life. You need a direction. Four sessions, a 30-day plan, and a paid Hero's Call to start.",
    url: "https://meypower.meyempire.com/adults",
  },
  twitter: {
    card: "summary_large_image",
    title: "Life coaching for adults 18–45 — MeyPower Academy",
    description: "Burnout, purpose, confidence and the next step. Bellville or online.",
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Service",
      "@id": "https://meypower.meyempire.com/adults/#service",
      name: HERO_JOURNEY.name,
      serviceType: "Life coaching for adults",
      description:
        "A four-session one-to-one coaching package for adults 18–45, with an intake, a direction map and a 30-day action plan.",
      provider: { "@id": "https://meypower.meyempire.com/#practice" },
      areaServed: { "@type": "City", name: "Bellville", containedInPlace: { "@type": "City", name: "Cape Town" } },
      offers: {
        "@type": "Offer",
        name: HERO_JOURNEY.name,
        price: HERO_JOURNEY.price,
        priceCurrency: "ZAR",
        description: "Four 60-minute sessions, intake, direction map and 30-day plan.",
      },
    },
    {
      "@type": "Service",
      name: HERO_CALL.name,
      serviceType: "Coaching discovery call",
      provider: { "@id": "https://meypower.meyempire.com/#practice" },
      offers: {
        "@type": "Offer",
        name: HERO_CALL.name,
        price: HERO_CALL.price,
        priceCurrency: "ZAR",
        description: "30-minute online call, credited toward a package within 7 days.",
      },
    },
    {
      "@type": "FAQPage",
      "@id": "https://meypower.meyempire.com/adults/#faq",
      mainEntity: ADULT_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ],
};

export default function AdultsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <MeyPowerPageShell>
        <MeyPowerAdultHero />
        <MeyDivider element="lightning" />
        <MeyPowerAdultVillains />
        <MeyDivider element="lightning" />
        <MeyPowerAdultJourney />
        <MeyDivider element="lightning" />
        <MeyPowerCode
          id="how"
          tab="The method"
          title="The same code. A different room."
          lede="Find, train, use, show. The language is simple because the work has to survive a real week, not just a good session."
        />
        <MeyDivider element="lightning" />
        <MeyPowerAdultChanges />
        <MeyDivider element="lightning" />
        <MeyPowerAdultQuote />
        <MeyDivider element="lightning" />
        <MeyPowerAdultKidsDoor />
        <MeyDivider element="lightning" />
        <MeyPowerFaq
          faqs={ADULT_FAQS}
          id="faq"
          tab="Questions"
          title="Questions adults ask."
          lede="The short answers. If yours is not here, email me."
        />
      </MeyPowerPageShell>
    </>
  );
}
