import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import AvatarShell from "@/components/AvatarShell";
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
  keywords: [
    "MeyAvatar",
    "superhero festival",
    "Bellville",
    "Cape Town",
    "cosplay",
    "MeyAgency",
    "real life superheroes",
    "MeyMatrix",
    "Mey Empire",
  ],
  authors: [{ name: SITE.name }],
  creator: SITE.name,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: meyIsDevHost ? (SITE.name + " Dev") : SITE.name, statusBarStyle: "default" },
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/apple-touch-icon.png",
  },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: SITE.locale,
    url: SITE.url,
    title: SITE.title,
    description: SITE.description,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
  },
  };
}

export const viewport: Viewport = {
  themeColor: "#faf8f6",
  colorScheme: "light",
  /* iOS Safari 26+ Liquid Glass: cover lets the page extend under
   * the floating bar (env() safe areas then resolve); the kit's
   * dock backing plate + explicit html/body ground carry the tint. */
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <AvatarShell>{children}</AvatarShell>
      </body>
    </html>
  );
}
