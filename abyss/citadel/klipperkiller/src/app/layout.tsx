import type { Metadata, Viewport } from "next";
import { Anton, Chakra_Petch, Inter, Maname } from "next/font/google";
import "./globals.css";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-load-anton", display: "swap" });
const chakra = Chakra_Petch({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-load-chakra", display: "swap" });
const inter = Inter({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-inter", display: "swap" });
const maname = Maname({ weight: "400", subsets: ["latin"], variable: "--font-load-maname", display: "swap" });

const fontVars = [anton.variable, chakra.variable, inter.variable, maname.variable].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://klipperkiller.meygod.com"),
  applicationName: "KlipperKiller — Super Stylist",
  title: "KlipperKiller — Super Stylist | Haircuts & Barbering in Bellville",
  description:
    "Superhero-grade fades, scissor cuts, beards and hot-towel shaves in Bellville, Cape Town. Walk-ins welcome — book KlipperKiller, the super stylist, for cuts and costume-ready styling in Cape Town.",
  icons: {
    icon: [{ url: "/klipperkiller.svg", type: "image/svg+xml" }],
    apple: [{ url: "/klipperkiller.svg" }],
  },
  openGraph: {
    type: "website",
    siteName: "KlipperKiller — Super Stylist",
    title: "KlipperKiller — Super Stylist | Bellville Barbering",
    description:
      "Fades that save the day. Haircuts, beard sculpting, hot-towel shaves and styling in Bellville, Cape Town. Book online.",
    images: [{ url: "/klipperkiller.svg" }],
  },
  twitter: {
    card: "summary",
    title: "KlipperKiller — Super Stylist",
    description: "Superhero hair styling & barbering in Bellville, Cape Town.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0513",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${fontVars}`} suppressHydrationWarning>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
