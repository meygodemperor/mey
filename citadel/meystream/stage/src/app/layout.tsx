import type { Metadata, Viewport } from "next";
import { Oswald, Figtree, IBM_Plex_Mono, Chakra_Petch } from "next/font/google";
import { MeyShell } from "@meygod/core";
import { MeyAuthProvider } from "@meygod/auth/context";
import { MeyAuthGateProvider } from "@meygod/auth/gate";
import "./globals.css";

// Same families the `meygod` brand stage renders with (role wiring lives on
// the brand's stage.fonts; the app only loads the families).
const oswald = Oswald({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-oswald" });
const figtree = Figtree({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-figtree" });
const ibmplex = IBM_Plex_Mono({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-load-ibmplex" });
const chakra = Chakra_Petch({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-load-chakra" });

const fontVars = [oswald.variable, figtree.variable, ibmplex.variable, chakra.variable].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://meystream.vercel.app"),
  title: "MeyStream — Live from the Cult",
  description: "The 24/7 live compositor. Laptop encodes, Pi manages, all are welcome.",
};

export const viewport: Viewport = {
  themeColor: "#0b0605",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={fontVars}>
      <body className="min-h-screen antialiased">
        <MeyShell brand="meygod">
          <MeyAuthProvider nextAfterLogin="/admin">
            <MeyAuthGateProvider nextAfterLogin="/admin">
              {children}
            </MeyAuthGateProvider>
          </MeyAuthProvider>
        </MeyShell>
      </body>
    </html>
  );
}
