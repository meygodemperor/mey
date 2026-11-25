import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Chakra_Petch, Figtree, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-load-bricolage",
  display: "swap",
});

/* The `Mey` prefix in the wordmark is always Chakra Petch — never tunable. */
const chakra = Chakra_Petch({
  weight: ["600", "700"],
  subsets: ["latin"],
  variable: "--font-load-chakra",
  display: "swap",
});

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-load-figtree",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-load-mono",
  display: "swap",
});

const fontVars = [bricolage.variable, chakra.variable, figtree.variable, mono.variable].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://meypower.meyempire.com"),
  applicationName: "MeyPower Academy",
  title: {
    default: "MeyPower Academy — Superhero life coaching for kids 7–14 in Bellville",
    template: "%s — MeyPower Academy",
  },
  description:
    "One-to-one superhero life coaching for kids 7–14 in Bellville, Cape Town. Help your child find their superpower — passion plus strengths — and practise using it. Parent-first. Adults 18–45 welcome too.",
  keywords: [
    "life coaching for kids Bellville",
    "superhero coaching kids Cape Town",
    "kids confidence coaching Bellville",
    "parent child coaching Cape Town",
    "adult life coaching Bellville",
    "burnout coaching Cape Town",
    "MeyPower Academy",
  ],
  authors: [{ name: "MeyPower Academy" }],
  category: "Coaching",
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/meypower.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "MeyPower Academy",
    locale: "en_ZA",
    title: "MeyPower Academy — Every kid has a superpower.",
    description:
      "Superhero life coaching for kids 7–14 in Bellville. One-to-one, parent-first, four sessions. Adults 18–45 welcome too.",
  },
  twitter: {
    card: "summary_large_image",
    title: "MeyPower Academy — Every kid has a superpower.",
    description: "Superhero life coaching for kids 7–14 in Bellville. Adults 18–45 welcome too.",
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f3ea",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
