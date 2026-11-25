import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MeyDrone — flight deck",
  description: "Local control deck for the FLOW-UFO / M9 quadcopter, relayed through the Pi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
