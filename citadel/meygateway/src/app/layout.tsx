import type { Metadata, Viewport } from "next";
import { SITE } from "@/lib/site";
import "./globals.css";


export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  applicationName: SITE.name,
  title: {
    default: SITE.title,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  keywords: [
    "MeyGateway",
    "MeyAgency",
    "MeyTranscendance",
    "MeyCitadel",
    "MeySaviour",
    "MeyVanguard",
    "MeyMatrix",
    "GodEmperor",
    "superhero enterprises",
    "the Awakening",
    "superhero investment fund",
    "twelve enterprises",
  ],
  authors: [{ name: "MeyGateway" }],
  creator: "MeyGateway",
  category: "fiction",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_ZA",
    url: SITE.url,
    title: SITE.tagline,
    description: SITE.description,
  },
  twitter: {
    card: "summary",
    title: SITE.tagline,
    description: SITE.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#07060a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
