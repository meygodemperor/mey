import type { Metadata } from "next";
import {
  Anton,
  Archivo_Black,
  Alfa_Slab_One,
  Bebas_Neue,
  Oswald,
  Russo_One,
  Unbounded,
  Bricolage_Grotesque,
  Fraunces,
  Cinzel,
  Cinzel_Decorative,
  Chakra_Petch,
  Orbitron,
  Michroma,
  Syncopate,
  Manrope,
  Inter,
  Outfit,
  Exo_2,
  IBM_Plex_Mono,
} from "next/font/google";
import "./globals.css";

// Vanguard display — poster / protest / struggle-pink brutalism
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-load-anton" });
const archivo = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-load-archivo" });
const alfa = Alfa_Slab_One({ weight: "400", subsets: ["latin"], variable: "--font-load-alfa" });
const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-load-bebas" });
const oswald = Oswald({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-oswald" });
const russo = Russo_One({ weight: "400", subsets: ["latin"], variable: "--font-load-russo" });
const unbounded = Unbounded({ weight: ["400", "600", "800"], subsets: ["latin"], variable: "--font-load-unbounded" });
const bricolage = Bricolage_Grotesque({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-bricolage" });
const fraunces = Fraunces({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-fraunces" });
const cinzel = Cinzel({ weight: ["400", "700", "900"], subsets: ["latin"], variable: "--font-load-cinzel" });
const cinzelDec = Cinzel_Decorative({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-load-cinzeldec" });
// Vanguard tech — Mey half
const chakra = Chakra_Petch({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-load-chakra" });
const orbitron = Orbitron({ weight: ["400", "600", "800"], subsets: ["latin"], variable: "--font-load-orbitron" });
const michroma = Michroma({ weight: "400", subsets: ["latin"], variable: "--font-load-michroma" });
const syncopate = Syncopate({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-load-syncopate" });
// Body + mono
const manrope = Manrope({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-manrope" });
const inter = Inter({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-inter" });
const outfit = Outfit({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-outfit" });
const exo2 = Exo_2({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-exo2" });
const ibmplex = IBM_Plex_Mono({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-load-ibmplex" });

const fontVars = [
  anton.variable, archivo.variable, alfa.variable, bebas.variable, oswald.variable,
  russo.variable, unbounded.variable, bricolage.variable, fraunces.variable,
  cinzel.variable, cinzelDec.variable, chakra.variable, orbitron.variable,
  michroma.variable, syncopate.variable, manrope.variable, inter.variable,
  outfit.variable, exo2.variable, ibmplex.variable,
].join(" ");

export const metadata: Metadata = {
  title: "MeyVanguard — The Eye Sees. The Hand Builds.",
  description:
    "MeyVanguard is a political movement for radical subsidiarity: liquid democracy, community-owned utilities, open budgets. Wake up. Level up. Become.",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "MeyVanguard — Power to the Node",
    description:
      "We don't want your vote. We want your voice. Join the Vanguard, endorse actions, build the republic from the ward up.",
    images: ["/logo.svg"],
  },
};

export const viewport = {
  themeColor: "#140309",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${fontVars}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
