import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Oswald, Space_Grotesk } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const chakraPetch = Chakra_Petch({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-chakra-petch",
  display: "swap",
});

const fontVars = [oswald.variable, spaceGrotesk.variable, chakraPetch.variable].join(" ");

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
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
