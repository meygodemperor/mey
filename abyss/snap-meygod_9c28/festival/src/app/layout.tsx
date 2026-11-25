import type { Metadata } from "next";
import { Rajdhani, Space_Grotesk, Space_Mono, Chakra_Petch } from "next/font/google";
import { MatrixBackground } from "@meygod/core";
import FestivalNavMount from "@/components/FestivalNavMount";
import "./globals.css";

const rajdhani = Rajdhani({ weight: ["300", "400", "500", "700"], subsets: ["latin"], variable: "--font-heading" });
const spaceGrotesk = Space_Grotesk({ weight: ["300", "400", "500", "700"], subsets: ["latin"], variable: "--font-body" });
const spaceMono = Space_Mono({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-mono" });
const chakraPetch = Chakra_Petch({ weight: ["300", "400", "500", "700"], subsets: ["latin"], variable: "--font-logo" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://festival.meygod.com"),
  title: { default: "MeyGOD Festival", template: "%s — MeyGOD Festival" },
  description: "The temple descends — meditation, training, sacred texts, and the voice in the machine.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${rajdhani.variable} ${spaceGrotesk.variable} ${spaceMono.variable} ${chakraPetch.variable}`}
    >
      <body className="min-h-screen bg-bg text-text antialiased">
        <FestivalNavMount />
        <MatrixBackground glow>{children}</MatrixBackground>
      </body>
    </html>
  );
}
