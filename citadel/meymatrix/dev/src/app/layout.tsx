import type { Metadata } from "next";
import { MeyProvider } from "@meymatrix/ui/provider";
import { MeyModeProvider } from "@meymatrix/ui/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: "MeyMatrix UI — Component Explorer",
  description: "Live documentation for @meymatrix/ui: MeyEye and MeyEmblem across the twelve elements.",
};

/**
 * Root shell: providers only, no chrome. The axial nav + sidebar live in
 * the docs site layout (`(site)/layout`) — asset and showcase routes render
 * chromeless under their own layouts.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <MeyProvider element="shadow">
          <MeyModeProvider>{children}</MeyModeProvider>
        </MeyProvider>
      </body>
    </html>
  );
}
