import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import ChessShell from "@/components/ChessShell";
import MeyPwaMount from "@/components/pwa/MeyPwaMount";
import { SITE } from "@/lib/site";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const meyIsDevHost = ((await headers()).get("host") ?? "").startsWith("dev.");
  return {
  metadataBase: new URL(SITE.url),
  applicationName: SITE.name,
  title: {
    default: SITE.title,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: meyIsDevHost ? (SITE.name + " Dev") : SITE.name, statusBarStyle: "black-translucent" },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#12100f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <ChessShell>{children}</ChessShell>
        <MeyPwaMount />
      </body>
    </html>
  );
}
