import type { Metadata } from "next";
import { Chakra_Petch, Oswald, Space_Grotesk } from "next/font/google";
import "./funding.css";

/** Pack voices — loaded here only, so the shared assets layout is untouched. */
const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});
const grotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});
const chakra = Chakra_Petch({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-chakra-petch",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MeyGateway — Founding Fund",
  description:
    "Twelve superhero enterprises. One founder pool, 12% of each enterprise. $10,000,000 founding target. Twelve A4 sheets, black and white.",
};

export default function MeyGatewayFundingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={["gwf-root", oswald.variable, grotesk.variable, chakra.variable].join(" ")}>
      {children}
    </div>
  );
}
