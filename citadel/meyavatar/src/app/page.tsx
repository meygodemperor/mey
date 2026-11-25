import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import { NextFestival, WhatItIs, WhatsOn } from "@/components/landing/HomeSections";
import LandingHero from "@/components/landing/LandingHero";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: "/" },
};

const orgSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE.name,
  url: SITE.url,
  email: SITE.email,
  description: SITE.description,
  slogan: SITE.tagline,
};

export default function HomePage() {
  return (
    <>
      <MeyPageChrome showFooter />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
      />
      <LandingHero />
      <WhatItIs />
      <WhatsOn />
      <NextFestival />
    </>
  );
}
