import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Unbounded } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { SITE } from "@/lib/site";
import "./globals.css";

/**
 * Host-loaded display faces the live site voices with: Unbounded for
 * the accent lines and pills, IBM Plex Mono for the micro-labels
 * (the pack's label face stays JetBrains Mono — these two carry the
 * landing's exact register).
 */
const display = Unbounded({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--font-vg-display" });
const plexMono = IBM_Plex_Mono({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-vg-mono" });

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  metadataBase: new URL(SITE.url),
  applicationName: SITE.name,
  title: {
    default: SITE.title,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: SITE.title,
    description: SITE.description,
    url: SITE.url,
    siteName: SITE.name,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#140309",
  colorScheme: "dark light",
  // App-frame contract: cover the notch (safe-area insets apply) and
  // resize content for the on-screen keyboard instead of overlaying it.
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${plexMono.variable}`}>
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
