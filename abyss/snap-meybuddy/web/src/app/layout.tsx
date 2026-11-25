import type { Metadata } from "next";
import {
  Baloo_2,
  Balsamiq_Sans,
  Bungee,
  Caprasimo,
  Chakra_Petch,
  Cherry_Bomb_One,
  Chewy,
  Comfortaa,
  Fredoka,
  Fugaz_One,
  Gochi_Hand,
  Luckiest_Guy,
  Patrick_Hand,
  Rajdhani,
  Righteous,
  Shrikhand,
  Space_Grotesk,
  Titan_One,
} from "next/font/google";
import "./globals.css";
import { HydrateGate, ThemeStage } from "@meybuddy/core";
import StoreShell from "@/components/StoreShell";

const chakra = Chakra_Petch({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-load-logo" });
const rajdhani = Rajdhani({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-load-heading" });
const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-load-body" });
const baloo = Baloo_2({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-load-baloo" });
const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-load-fredoka" });
const chewy = Chewy({ subsets: ["latin"], weight: ["400"], variable: "--font-load-chewy" });
const titan = Titan_One({ subsets: ["latin"], weight: ["400"], variable: "--font-load-titan" });
const shrikhand = Shrikhand({ subsets: ["latin"], weight: ["400"], variable: "--font-load-shrikhand" });
const lucky = Luckiest_Guy({ subsets: ["latin"], weight: ["400"], variable: "--font-load-lucky" });
const bungee = Bungee({ subsets: ["latin"], weight: ["400"], variable: "--font-load-bungee" });
const gochi = Gochi_Hand({ subsets: ["latin"], weight: ["400"], variable: "--font-load-gochi" });
const balsamiq = Balsamiq_Sans({ subsets: ["latin"], weight: ["700"], variable: "--font-load-balsamiq" });
const comfortaa = Comfortaa({ subsets: ["latin"], weight: ["700"], variable: "--font-load-comfortaa" });
const cherry = Cherry_Bomb_One({ subsets: ["latin"], weight: ["400"], variable: "--font-load-cherry" });
const caprasimo = Caprasimo({ subsets: ["latin"], weight: ["400"], variable: "--font-load-caprasimo" });
const fugaz = Fugaz_One({ subsets: ["latin"], weight: ["400"], variable: "--font-load-fugaz" });
const righteous = Righteous({ subsets: ["latin"], weight: ["400"], variable: "--font-load-righteous" });
const patrick = Patrick_Hand({ subsets: ["latin"], weight: ["400"], variable: "--font-load-patrick" });

export const metadata: Metadata = {
  metadataBase: new URL("https://meybuddy.meyempire.com"),
  title: {
    default: "MeyBuddy — Weed Shop, Cape Town",
    template: "%s | MeyBuddy",
  },
  description:
    "MeyBuddy is your Cape Town weed shop: cannabis flower, pre-rolls, edibles, accessories, and the MeyGOD line. Reserve ahead for in-store pickup. Strictly 18+.",
  openGraph: {
    siteName: "MeyBuddy",
    type: "website",
    locale: "en_ZA",
    images: [{ url: "/logo_nobg.png", width: 1024, height: 1024, alt: "MeyBuddy mark" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/logo_nobg.png"],
  },
  icons: {
    icon: [{ url: "/logo_nobg.png", type: "image/png" }],
  },
};

const loaded = [
  chakra.variable,
  rajdhani.variable,
  grotesk.variable,
  baloo.variable,
  fredoka.variable,
  chewy.variable,
  titan.variable,
  shrikhand.variable,
  lucky.variable,
  bungee.variable,
  gochi.variable,
  balsamiq.variable,
  comfortaa.variable,
  cherry.variable,
  caprasimo.variable,
  fugaz.variable,
  righteous.variable,
  patrick.variable,
].join(" ");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={loaded}>
      <body>
        <ThemeStage />
        <HydrateGate />
        <StoreShell />
        {children}
      </body>
    </html>
  );
}
