import type { Metadata, Viewport } from "next";
import {
  Oswald,
  Unbounded,
  Exo_2,
  Chakra_Petch,
  IBM_Plex_Mono,
} from "next/font/google";
import "./globals.css";

const oswald = Oswald({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-oswald" });
const unbounded = Unbounded({ weight: ["400", "600", "800"], subsets: ["latin"], variable: "--font-load-unbounded" });
const exo2 = Exo_2({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-exo2" });
const chakra = Chakra_Petch({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-load-chakra" });
const ibmplex = IBM_Plex_Mono({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-load-ibmplex" });

const fontVars = [
  oswald.variable,
  unbounded.variable,
  exo2.variable,
  chakra.variable,
  ibmplex.variable,
].join(" ");

export const metadata: Metadata = {
  applicationName: "MeyVanguard Asset Generation",
  title: "MeyVanguard — Deed of Foundation",
  description:
    "Printable IEC Annexure 6 Deed of Foundation signature sheet for MeyVanguard (MEYVANGD).",
};

export const viewport: Viewport = {
  themeColor: "#140309",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${fontVars}`} suppressHydrationWarning>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
