import type { Metadata } from "next";
import { DevShell } from "@/components/dev-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "MeyMatrix UI — Component Explorer",
  description: "Live documentation for @meymatrix/ui: MeyEye and MeyEmblem across the twelve elements.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <DevShell>{children}</DevShell>
      </body>
    </html>
  );
}
