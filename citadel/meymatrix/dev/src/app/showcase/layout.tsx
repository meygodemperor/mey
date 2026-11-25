import type { Metadata } from "next";
import { Oswald, Space_Grotesk } from "next/font/google";

/**
 * The showcase group carries its own type voices, exactly as the MeyAvatar
 * app does: Oswald for the display and label roles, Space Grotesk for body.
 * The faces are exposed as vars and re-pointed inside the page CSS, because
 * the shell's inline element theme wins on the shell element itself.
 */
const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ShowcaseLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${oswald.variable} ${spaceGrotesk.variable}`}>{children}</div>;
}
