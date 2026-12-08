import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Offline",
  description: "You are offline — the board is still with you.",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <section className="grid min-h-dvh place-items-center px-4 py-12 text-center">
      <div className="grid gap-3">
        <span
          aria-hidden
          className="mx-auto grid h-16 w-16 place-items-center rounded-full text-ch-ink"
          style={{ background: "var(--primary)" }}
        >
          <WifiOff size={28} />
        </span>
        <h1 className="ch-h1">
          Offline — the board is <em>still with you.</em>
        </h1>
        <p className="ch-lede mx-auto max-w-sm">
          {SITE.name} keeps your archive on this device. Reconnect to sync, or use what is already
          here — nothing is lost, nothing blocks.
        </p>
      </div>
    </section>
  );
}
