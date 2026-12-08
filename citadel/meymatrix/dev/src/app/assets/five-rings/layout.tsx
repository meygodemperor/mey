import type { Metadata } from "next";
import { Oswald, Space_Grotesk } from "next/font/google";
import "./five-rings.css";

/** MeyAvatar voices for the handmade book: Oswald headings, Space Grotesk body. */
const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fr-heading",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-fr-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Book of Five Rings",
  description:
    "Miyamoto Musashi's Book of Five Rings as an A5 book: two A5 pages per A4 landscape sheet, fronts and backs duplex files, chapter eyes in black-and-white outline, MeyAvatar voices. Exports through print PDFs, never the print engine.",
};

export default function FiveRingsLayout({ children }: { children: React.ReactNode }) {
  return <div className={`fr-root ${oswald.variable} ${spaceGrotesk.variable}`}>{children}</div>;
}
