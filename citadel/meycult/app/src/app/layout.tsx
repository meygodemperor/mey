import type { Metadata, Viewport } from "next";
import {
  Rajdhani,
  Space_Grotesk,
  Space_Mono,
  Chakra_Petch,
  New_Rocker,
  Noto_Sans_Egyptian_Hieroglyphs,
} from "next/font/google";
import "./globals.css";
import PwaRegister from "@meygod/pwa/register";
import { MeyAuthProvider } from "@meygod/auth";

/**
 * Synchronous pre-chunk worker eviction (development only). A previously
 * installed caching worker pins stale JS chunks against fresh SSR HTML
 * (hydration mismatches + stale stages) and self-perpetuates via cache-first
 * hits — stale bundles never execute new eviction code, so the fix must run
 * before any chunk loads. This inline script unregisters all workers and
 * wipes all caches during HTML parsing; subsequent chunk fetches then miss
 * every cache and hit the network. Server-rendered, so the environment check
 * is exact. Production keeps its real worker (branch is dead-code-eliminated
 * there).
 */
const DEV_SW_EVICT = `(function(){try{if(!("serviceWorker" in navigator))return;navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){try{r.unregister()}catch(e){}})}).catch(function(){});if(window.caches&&caches.keys){caches.keys().then(function(ks){ks.forEach(function(k){try{caches.delete(k)}catch(e){}})}).catch(function(){})}}catch(e){}})();`;

const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-load-rajdhani",
});
const grotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-load-grotesk",
});
const mono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-load-mono",
});
const chakra = Chakra_Petch({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-load-chakra",
});
const rocker = New_Rocker({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-load-rocker",
});
const hiero = Noto_Sans_Egyptian_Hieroglyphs({
  subsets: ["egyptian-hieroglyphs"],
  weight: ["400"],
  variable: "--font-load-hiero",
});

const fontVars = [
  rajdhani.variable,
  grotesk.variable,
  mono.variable,
  chakra.variable,
  rocker.variable,
  hiero.variable,
].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://meycult.meygod.com"),
  applicationName: "MeyCult",
  title: "MeyCult — Welcome to the Cult",
  description:
    "A gamified prediction market on Base L2. Turn real-world predictions into an RPG adventure. Welcome to the MeyCult.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "MeyCult",
    statusBarStyle: "black",
  },
  icons: {
    icon: "/favicon.svg",
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "MeyCult",
    title: "MeyCult",
    description: "Where Foresight Becomes Fortune. Gamified prediction market on Base L2.",
  },
};

export const viewport: Viewport = {
  themeColor: "#141003",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${fontVars}`} suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <MeyAuthProvider nextAfterLogin="/occult/boon">
          {children}
        </MeyAuthProvider>
        {/* Production only: a dev-time worker would precache Turbopack HMR
            bundles and serve stale JS against fresh SSR HTML (hydration
            mismatches + stale stages). */}
        {process.env.NODE_ENV === "production" ? (
          <PwaRegister />
        ) : (
          <script dangerouslySetInnerHTML={{ __html: DEV_SW_EVICT }} />
        )}
      </body>
    </html>
  );
}
