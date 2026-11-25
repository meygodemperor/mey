import type { Metadata } from "next";
import Script from "next/script";
import {
  Alfa_Slab_One,
  Anton,
  Archivo_Black,
  Audiowide,
  Bangers,
  Barlow_Condensed,
  Bebas_Neue,
  Black_Ops_One,
  Bricolage_Grotesque,
  Bungee,
  Chakra_Petch,
  Cinzel,
  Exo_2,
  Figtree,
  IBM_Plex_Mono,
  Inter,
  Luckiest_Guy,
  Manrope,
  Marcellus,
  Michroma,
  Nunito_Sans,
  Orbitron,
  Oswald,
  Outfit,
  Playfair_Display,
  Public_Sans,
  Rajdhani,
  Russo_One,
  Saira_Condensed,
  Source_Sans_3,
  Space_Grotesk,
  Unbounded,
  Work_Sans,
} from "next/font/google";
import "./globals.css";

// Poster / comic display — the "GOD" half of the wordmark
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-load-anton" });
const archivo = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-load-archivo" });
const alfa = Alfa_Slab_One({ weight: "400", subsets: ["latin"], variable: "--font-load-alfa" });
const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-load-bebas" });
const bricolage = Bricolage_Grotesque({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-bricolage" });
const unbounded = Unbounded({ weight: ["400", "600", "800"], subsets: ["latin"], variable: "--font-load-unbounded" });
// Heroic tech — the "Mey" half + headings
const chakra = Chakra_Petch({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-load-chakra" });
const orbitron = Orbitron({ weight: ["400", "600", "800"], subsets: ["latin"], variable: "--font-load-orbitron" });
const audiowide = Audiowide({ weight: "400", subsets: ["latin"], variable: "--font-load-audiowide" });
const michroma = Michroma({ weight: "400", subsets: ["latin"], variable: "--font-load-michroma" });
// Editorial serif + body + mono
const cinzel = Cinzel({ weight: ["400", "700", "900"], subsets: ["latin"], variable: "--font-load-cinzel" });
const outfit = Outfit({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-outfit" });
const exo2 = Exo_2({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-exo2" });
const ibmplex = IBM_Plex_Mono({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-load-ibmplex" });
// Wave 3 — readable body workhorses
const inter = Inter({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-inter" });
const figtree = Figtree({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-figtree" });
const worksans = Work_Sans({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-worksans" });
const sourcesans = Source_Sans_3({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-sourcesans" });
const publicsans = Public_Sans({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-publicsans" });
const nunitosans = Nunito_Sans({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-load-nunitosans" });
// Wave 2 — comic marquee + mythic epic headings
const bungee = Bungee({ weight: "400", subsets: ["latin"], variable: "--font-load-bungee" });
const bangers = Bangers({ weight: "400", subsets: ["latin"], variable: "--font-load-bangers" });
const blackops = Black_Ops_One({ weight: "400", subsets: ["latin"], variable: "--font-load-blackops" });
const luckiest = Luckiest_Guy({ weight: "400", subsets: ["latin"], variable: "--font-load-luckiest" });
const russo = Russo_One({ weight: "400", subsets: ["latin"], variable: "--font-load-russo" });
const oswald = Oswald({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-oswald" });
const playfair = Playfair_Display({ weight: ["400", "600", "700", "800"], subsets: ["latin"], variable: "--font-load-playfair" });
const marcellus = Marcellus({ weight: "400", subsets: ["latin"], variable: "--font-load-marcellus" });
// Wave 2 — heroic body voices
const barlowc = Barlow_Condensed({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-load-barlowc" });
const rajdhani = Rajdhani({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-rajdhani" });
const spacegrot = Space_Grotesk({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-spacegrot" });
const sairac = Saira_Condensed({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-load-sairac" });
const manrope = Manrope({ weight: ["400", "500", "600", "700", "800"], subsets: ["latin"], variable: "--font-load-manrope" });

const fontVars = [
  anton.variable, archivo.variable, alfa.variable, bebas.variable,
  bricolage.variable, unbounded.variable,
  chakra.variable, orbitron.variable, audiowide.variable, michroma.variable,
  cinzel.variable, outfit.variable, exo2.variable, ibmplex.variable,
  bungee.variable, bangers.variable, blackops.variable, luckiest.variable,
  russo.variable, oswald.variable, playfair.variable, marcellus.variable,
  barlowc.variable, rajdhani.variable, spacegrot.variable, sairac.variable,
  manrope.variable,
  inter.variable, figtree.variable, worksans.variable, sourcesans.variable,
  publicsans.variable, nunitosans.variable,
].join(" ");

export const metadata: Metadata = {
  title: "MeyGOD — Inspiration",
  description:
    "Design lab for the MeyGOD look. Frontend only — customize the theme, lock the direction.",
  icons: { icon: "/logo.svg", apple: "/apple-icon.png" },
  appleWebApp: { capable: true, title: "MeyGOD", statusBarStyle: "default" },
};

/** Pre-paint theme boot — reads the persisted theme and sets font/geometry
 * vars before first paint so customized fonts never swap mid-load.
 * Documented mirror of store.ts font maps + DEFAULT_THEME (update together:
 * the server cannot read localStorage and cannot import client-module
 * values, so this copy lives here deliberately). */
const THEME_BOOT_MAPS = {
  hero: {
    ruthless: "var(--font-load-ruthless)", anton: "var(--font-load-anton)",
    archivo: "var(--font-load-archivo)", alfa: "var(--font-load-alfa)",
    bebas: "var(--font-load-bebas)", bricolage: "var(--font-load-bricolage)",
    unbounded: "var(--font-load-unbounded)",
  },
  rank: {
    ruthless: "var(--font-load-ruthless)", anton: "var(--font-load-anton)",
    archivo: "var(--font-load-archivo)", alfa: "var(--font-load-alfa)",
    bebas: "var(--font-load-bebas)", blackops: "var(--font-load-blackops)",
    bungee: "var(--font-load-bungee)", bangers: "var(--font-load-bangers)",
    luckiest: "var(--font-load-luckiest)", russo: "var(--font-load-russo)",
    oswald: "var(--font-load-oswald)", orbitron: "var(--font-load-orbitron)",
  },
  logo: {
    chakra: "var(--font-load-chakra)", orbitron: "var(--font-load-orbitron)",
    audiowide: "var(--font-load-audiowide)", michroma: "var(--font-load-michroma)",
  },
  heading: {
    cinzel: "var(--font-load-cinzel)", unbounded: "var(--font-load-unbounded)",
    bricolage: "var(--font-load-bricolage)", anton: "var(--font-load-anton)",
    bungee: "var(--font-load-bungee)", bangers: "var(--font-load-bangers)",
    oswald: "var(--font-load-oswald)", blackops: "var(--font-load-blackops)",
    luckiest: "var(--font-load-luckiest)", russo: "var(--font-load-russo)",
    playfair: "var(--font-load-playfair)", marcellus: "var(--font-load-marcellus)",
  },
  body: {
    outfit: "var(--font-load-outfit)", exo2: "var(--font-load-exo2)",
    rajdhani: "var(--font-load-rajdhani)", spacegrot: "var(--font-load-spacegrot)",
    manrope: "var(--font-load-manrope)", barlowc: "var(--font-load-barlowc)",
    sairac: "var(--font-load-sairac)", inter: "var(--font-load-inter)",
    figtree: "var(--font-load-figtree)", worksans: "var(--font-load-worksans)",
    sourcesans: "var(--font-load-sourcesans)", publicsans: "var(--font-load-publicsans)",
    nunitosans: "var(--font-load-nunitosans)",
  },
  tint: { porcelain: "#faf8f6", bone: "#f5f1ec", ash: "#efeae6" },
};

const THEME_BOOT_DEFAULTS = {
  heroFont: "ruthless", rankFont: "bungee", scoreFont: "bangers",
  meyFont: "chakra", headingFont: "oswald", bodyFont: "figtree",
  heroScale: 1.25, heroOverlap: 0.29, heroSpacing: 0, heroColor: "",
  accent: "#ff0606", lightTint: "porcelain",
};

function themeBootScript(): string {
  return `(function(){try{var M=${JSON.stringify(THEME_BOOT_MAPS)};var D=${JSON.stringify(THEME_BOOT_DEFAULTS)};var s={};try{s=(JSON.parse(localStorage.getItem("meygod-theme-v1")||"{}").state)||{};}catch(e){}function pick(m,k,f){return m[k]||m[f]||"";}var r=document.documentElement.style;r.setProperty("--font-hero",pick(M.hero,s.heroFont,D.heroFont));r.setProperty("--font-rank",pick(M.rank,s.rankFont,D.rankFont));r.setProperty("--font-score",pick(M.rank,s.scoreFont,D.scoreFont));r.setProperty("--font-logo",pick(M.logo,s.meyFont,D.meyFont));r.setProperty("--font-heading",pick(M.heading,s.headingFont,D.headingFont));r.setProperty("--font-body",pick(M.body,s.bodyFont,D.bodyFont));r.setProperty("--hero-scale",String(s.heroScale!=null?s.heroScale:D.heroScale));r.setProperty("--hero-overlap",((s.heroOverlap!=null?s.heroOverlap:D.heroOverlap))+"em");r.setProperty("--hero-spacing",((s.heroSpacing!=null?s.heroSpacing:D.heroSpacing))+"em");var hc=s.heroColor!=null?s.heroColor:D.heroColor;if(hc)r.setProperty("--hero-color",hc);else r.removeProperty("--hero-color");var a=s.accent||D.accent;r.setProperty("--color-accent",a);r.setProperty("--color-primary",a);r.setProperty("--color-bg",M.tint[s.lightTint]||M.tint[D.lightTint]);}catch(e){}})();`;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the pre-paint theme-boot script sets font
    // vars on <html> before hydration (official next-themes pattern) —
    // the diff is expected, never a bug.
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/fonts/RuthlessWreckinOne-7YlK.ttf"
          as="font"
          type="font/ttf"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen antialiased">
        <Script id="theme-boot" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeBootScript() }} />
        {children}
      </body>
    </html>
  );
}
