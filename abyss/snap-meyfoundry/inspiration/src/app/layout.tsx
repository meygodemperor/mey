import type { Metadata } from "next";
import {
  Baloo_2,
  Bungee,
  Chakra_Petch,
  Fredoka,
  Rajdhani,
  Righteous,
  Shrikhand,
  Space_Grotesk,
  Space_Mono,
  Titan_One,
} from "next/font/google";
import RainbowGlow from "@/components/RainbowGlow";
import FoundryStage from "@/components/FoundryStage";
import StyleLab from "@/components/StyleLab";
import "./globals.css";

const rajdhani = Rajdhani({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-heading",
});

const spaceGrotesk = Space_Grotesk({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-body",
});

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-mono",
});

const chakraPetch = Chakra_Petch({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-logo",
});

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-load-fredoka" });
const baloo = Baloo_2({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-load-baloo" });
const titan = Titan_One({ subsets: ["latin"], weight: ["400"], variable: "--font-load-titan" });
const shrikhand = Shrikhand({ subsets: ["latin"], weight: ["400"], variable: "--font-load-shrikhand" });
const bungee = Bungee({ subsets: ["latin"], weight: ["400"], variable: "--font-load-bungee" });
const righteous = Righteous({ subsets: ["latin"], weight: ["400"], variable: "--font-load-righteous" });

export const metadata: Metadata = {
  metadataBase: new URL("https://meyfoundry.meyempire.com"),
  title: {
    default: "MeyFoundry — Ons kan enigiets print. Cape Town 3D Print Shop",
    template: "%s — MeyFoundry",
  },
  description:
    "Cape Town 3D print shop — custom ashtrays, fidget spinners & odds & ends. Temu cheap, ons maak dit joune. Local, full-size, licensed. 50/50 family foundry built for retirement. Bambu P1S R15,836 to start.",
  openGraph: {
    title: "MeyFoundry — Ons kan enigiets print.",
    description: "Custom ashtrays, fidget spinners & anything else — printed in Cape Town in your colours, 2-4 days. 50/50 profits. One Bambu to start.",
    siteName: "MeyFoundry",
    locale: "en_ZA",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [{ url: "/logo.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${rajdhani.variable} ${spaceGrotesk.variable} ${spaceMono.variable} ${chakraPetch.variable} ${fredoka.variable} ${baloo.variable} ${titan.variable} ${shrikhand.variable} ${bungee.variable} ${righteous.variable}`}
    >
      <body className="min-h-screen bg-bg text-text antialiased overflow-x-hidden">
        <RainbowGlow />
        <FoundryStage />
        <div className="relative z-10 flex min-h-screen flex-col">{children}</div>
        <StyleLab />
      </body>
    </html>
  );
}
