import type { Metadata, Viewport } from "next";
import {
  Oswald,
  Unbounded,
  Exo_2,
  Chakra_Petch,
  Orbitron,
  Michroma,
  Syncopate,
  Anton,
  Archivo_Black,
  Alfa_Slab_One,
  Bebas_Neue,
  Russo_One,
  Bricolage_Grotesque,
  Fraunces,
  Manrope,
  Inter,
  Outfit,
  IBM_Plex_Mono,
} from "next/font/google";
import "./globals.css";
import PwaRegister from "@meygod/pwa/register";

const oswald = Oswald({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-oswald" });
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-load-anton" });
const archivo = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-load-archivo" });
const alfa = Alfa_Slab_One({ weight: "400", subsets: ["latin"], variable: "--font-load-alfa" });
const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-load-bebas" });
const russo = Russo_One({ weight: "400", subsets: ["latin"], variable: "--font-load-russo" });
const unbounded = Unbounded({ weight: ["400", "600", "800"], subsets: ["latin"], variable: "--font-load-unbounded" });
const bricolage = Bricolage_Grotesque({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-bricolage" });
const fraunces = Fraunces({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-fraunces" });
const chakra = Chakra_Petch({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-load-chakra" });
const orbitron = Orbitron({ weight: ["400", "600", "800"], subsets: ["latin"], variable: "--font-load-orbitron" });
const michroma = Michroma({ weight: "400", subsets: ["latin"], variable: "--font-load-michroma" });
const syncopate = Syncopate({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-load-syncopate" });
const manrope = Manrope({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-manrope" });
const inter = Inter({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-inter" });
const outfit = Outfit({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-outfit" });
const exo2 = Exo_2({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-exo2" });
const ibmplex = IBM_Plex_Mono({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-load-ibmplex" });

const fontVars = [
  oswald.variable, anton.variable, archivo.variable, alfa.variable, bebas.variable,
  russo.variable, unbounded.variable, bricolage.variable, fraunces.variable,
  chakra.variable, orbitron.variable, michroma.variable, syncopate.variable,
  manrope.variable, inter.variable, outfit.variable, exo2.variable, ibmplex.variable,
].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://meyvanguard.meygod.com"),
  applicationName: "MeyVanguard",
  title: "MeyVanguard — Building the Awakening.",
  description:
    "A movement for radical subsidiarity in Bellville, Cape Town: liquid democracy, community-owned utilities, open budgets. Stand in the 4 November 2026 municipal election.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "MeyVanguard",
    statusBarStyle: "black",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "MeyVanguard",
    title: "MeyVanguard — Power to the People",
    description: "We don't want your vote. We want your voice. Build the republic from the Agency up.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "MeyVanguard sigil" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "MeyVanguard — Power to the People",
    description: "We don't want your vote. We want your voice. Build the republic from the Agency up.",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${fontVars}`} suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
