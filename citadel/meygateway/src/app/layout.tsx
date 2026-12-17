import type { Metadata, Viewport } from "next";
import { SITE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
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
  colorScheme: "dark light",
  // App-frame contract: cover the notch (safe-area insets apply) and
  // resize content for the on-screen keyboard instead of overlaying it.
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
