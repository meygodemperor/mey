import type { Metadata } from "next";
import { MeyPowerPageShell } from "@/components/MeyPowerChrome";
import { MeyPowerBookingPage } from "@/components/MeyPowerBookingForm";
import { HERO_CALL } from "@/lib/content";

export const metadata: Metadata = {
  title: "Book a Hero's Call",
  description:
    "Book a 30-minute Hero's Call with MeyPower Academy. R350, online, one-to-one. For kids 7–14, the call is with the parent or guardian. Credited toward a package within 7 days.",
  alternates: { canonical: "/book" },
  openGraph: {
    type: "website",
    siteName: "MeyPower Academy",
    title: "Book a Hero's Call — MeyPower Academy",
    description:
      "A paid, 30-minute online conversation. R350, credited toward a package within 7 days. Parent-first for kids 7–14.",
    url: "https://meypower.meyempire.com/book",
  },
  twitter: {
    card: "summary_large_image",
    title: "Book a Hero's Call — MeyPower Academy",
    description: "A paid, 30-minute online conversation. R350, credited toward a package within 7 days.",
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: HERO_CALL.name,
  serviceType: "Coaching discovery call",
  provider: { "@id": "https://meypower.meyempire.com/#practice" },
  areaServed: { "@type": "City", name: "Bellville", containedInPlace: { "@type": "City", name: "Cape Town" } },
  offers: {
    "@type": "Offer",
    name: HERO_CALL.name,
    price: HERO_CALL.price,
    priceCurrency: "ZAR",
    description:
      "30-minute online 1:1 call. Credited toward a package booked within 7 days. For kids, the parent or guardian attends.",
  },
};

export default function BookPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <MeyPowerPageShell>
        <MeyPowerBookingPage />
      </MeyPowerPageShell>
    </>
  );
}
