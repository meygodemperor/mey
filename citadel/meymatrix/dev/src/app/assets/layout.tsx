import type { Metadata } from "next";
import { Anton, Inter, Maname, New_Rocker } from "next/font/google";
import { AssetsChrome } from "./assets-chrome";
import "./sheet.css";

/** Flyer faces — loaded here so the asset sheets carry the project voices.
 * Chakra Petch / Rajdhani / Oswald / Space Grotesk come from `@meymatrix/font`. */
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-load-anton", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-load-inter", display: "swap" });
const maname = Maname({ weight: "400", subsets: ["latin"], variable: "--font-load-maname", display: "swap" });
const newRocker = New_Rocker({ weight: "400", subsets: ["latin"], variable: "--font-load-newrocker", display: "swap" });

const fontVars = [anton.variable, inter.variable, maname.variable, newRocker.variable].join(" ");

export const metadata: Metadata = {
  title: "MeyMatrix — Assets",
  description: "Printable assets — flyers, posters and cards — generated from @meymatrix/ui.",
};

/**
 * Asset pages print — no sidebar (that lives on the docs site only). The
 * top axial nav stays, so every sheet previews in the selected element
 * voice; the font roles load here either way.
 */
export default function AssetsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AssetsChrome>
      <div className={`assets-root ${fontVars}`}>{children}</div>
    </AssetsChrome>
  );
}
