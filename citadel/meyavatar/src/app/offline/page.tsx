import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import MeyOfflineActions from "@/components/pwa/MeyOfflineActions";

export const metadata: Metadata = {
  title: "Offline",
  description: "You are offline — your progress is safe on this device and syncs when you reconnect.",
  robots: { index: false, follow: false },
};

/** The worker's navigation fallback — served from cache when nothing loads. */
export default function OfflinePage() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div className="w-full max-w-md rounded border-2 border-av-ink bg-white p-8 shadow-aw">
          <p className="av-kicker">No connection</p>
          <h1 className="av-h1">
            You are <em>offline.</em>
          </h1>
          <p className="av-lede">
            The festival grounds dropped away, but your progress is safe on this device. Keep going —
            everything syncs the moment you reconnect.
          </p>
        </div>
      </section>
    </>
  );
}
