import type { Metadata } from "next";
import { Rajdhani, Space_Grotesk, Space_Mono, Chakra_Petch } from "next/font/google";
import { MatrixBackground } from "@meygod/core";
import "./globals.css";

const rajdhani = Rajdhani({ weight: ["300", "400", "500", "700"], subsets: ["latin"], variable: "--font-heading" });
const spaceGrotesk = Space_Grotesk({ weight: ["300", "400", "500", "700"], subsets: ["latin"], variable: "--font-body" });
const spaceMono = Space_Mono({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-mono" });
const chakraPetch = Chakra_Petch({ weight: ["300", "400", "500", "700"], subsets: ["latin"], variable: "--font-logo" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://survey.meygod.com"),
  title: { default: "MeyGOD Surveys", template: "%s — MeyGOD Surveys" },
  description: "Speak, hero — surveys of the faith. Every answer a spell.",
  icons: { icon: "/favicon.svg" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${rajdhani.variable} ${spaceGrotesk.variable} ${spaceMono.variable} ${chakraPetch.variable}`}
    >
      <body className="min-h-screen bg-bg text-text antialiased">
        <MatrixBackground glow>{children}</MatrixBackground>
      </body>
    </html>
  );
}
