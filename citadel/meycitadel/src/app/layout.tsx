import type { Metadata, Viewport } from "next";
import { Maname } from "next/font/google";
import { AppShell } from "@/components/AppShell";

// Cloister display face, host-loaded (the pack names "Maname" with a
// Georgia fallback; this binds the real face via --font-load-maname,
// wired in globals.css under [data-mey-theme="cloister"]).
const maname = Maname({ subsets: ["latin"], weight: "400", variable: "--font-load-maname", display: "swap" });
import { SITE } from "@/lib/site";
import "./globals.css";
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
};

export const viewport: Viewport = {
  themeColor: "#08110d",
  colorScheme: "dark light",
  // App-frame contract: cover the notch (safe-area insets apply) and
  // resize content for the on-screen keyboard instead of overlaying it.
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={maname.variable} suppressHydrationWarning>
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
