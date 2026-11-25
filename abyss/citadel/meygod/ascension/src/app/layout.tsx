import type { Metadata, Viewport } from "next";
import { Oswald, Figtree, IBM_Plex_Mono, Chakra_Petch } from "next/font/google";
import { MeyShell } from "@meygod/core";
import { MeyAuthProvider } from "@meygod/auth/context";
import { MeyAuthGateProvider } from "@meygod/auth/gate";
import TrialsSession from "@/components/trials/TrialsSession";
import "./globals.css";

// Only the fonts the `meygod` brand's stage actually renders with. The role
// wiring (which var feeds --font-heading/body/mono/logo) lives on the brand's
// `stage.fonts`, so the app just loads the families under the agreed names.
const oswald = Oswald({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-oswald" });
const figtree = Figtree({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-figtree" });
const ibmplex = IBM_Plex_Mono({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-load-ibmplex" });
const chakra = Chakra_Petch({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-load-chakra" });

const fontVars = [oswald.variable, figtree.variable, ibmplex.variable, chakra.variable].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://ascension.meygod.com"),
  title: "MeyGod — Religion of Superheroes",
  description: "Calling heroes to rise, overcome, and become. Die to the old self, train daily, return with fire.",
  icons: { icon: "/logo.svg", apple: "/apple-icon.png" },
  appleWebApp: { capable: true, title: "MeyGod", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#faf8f6",
  colorScheme: "light",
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
          <MeyAuthProvider nextAfterLogin="/trials">
            <MeyAuthGateProvider nextAfterLogin="/trials">
              {children}
              <TrialsSession />
            </MeyAuthGateProvider>
          </MeyAuthProvider>
        </MeyShell>
      </body>
    </html>
  );
}
