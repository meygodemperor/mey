import type { Metadata, Viewport } from "next";
import { Oswald, Bebas_Neue, Inter, Chakra_Petch, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const oswald = Oswald({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-oswald" });
const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-load-bebas" });
const inter = Inter({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-inter" });
const chakra = Chakra_Petch({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-load-chakra" });
const ibmplex = IBM_Plex_Mono({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-load-ibmplex" });

const fontVars = [oswald.variable, bebas.variable, inter.variable, chakra.variable, ibmplex.variable].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://millgrey.meygod.com"),
  applicationName: "MillGrey Woodworks",
  title: "MillGrey Woodworks — Woodworking & Carpentry in Bellville, Cape Town",
  description:
    "Custom furniture, kitchens, built-in cupboards, doors, decking and repairs. Serving Bellville, Durbanville, Parow, Brackenfell, Kuils River and greater Cape Town. Est. 2023.",
  icons: {
    icon: [{ url: "/friends/millgrey-500.jpg", type: "image/jpeg" }],
    apple: [{ url: "/friends/millgrey-500.jpg" }],
  },
  openGraph: {
    type: "website",
    siteName: "MillGrey Woodworks",
    title: "MillGrey Woodworks — Bellville Carpentry & Custom Furniture",
    description:
      "Bespoke woodwork in Bellville: kitchens, built-ins, furniture, decking. Free quotes, WhatsApp us your photos and measurements.",
    images: [{ url: "/friends/millgrey-500.jpg", width: 500, height: 500, alt: "MillGrey Woodworks badge" }],
  },
  twitter: {
    card: "summary",
    title: "MillGrey Woodworks — Bellville Carpentry",
    description: "Custom furniture, kitchens, built-ins, decking. Bellville & greater Cape Town. Est. 2023.",
    images: ["/friends/millgrey-500.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#121110",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${fontVars}`} suppressHydrationWarning>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
