import type { Metadata } from "next";
import { SettingsPanel } from "@/components/SettingsPanel";

export const metadata: Metadata = {
  title: "Settings",
  description: "MeyGateway settings — void/dawn mode and app installation.",
  alternates: { canonical: "/settings" },
  robots: { index: false, follow: true },
};

/** Settings — appearance and install, outside the eyes-only nav row. */
export default function SettingsPage() {
  return (
    <section className="gw-section relative" aria-labelledby="gw-settings-title">
      <div className="gw-container">
        <div className="mx-auto max-w-[62ch] text-center">
          <p className="gw-kicker justify-center">Settings</p>
          <h1 id="gw-settings-title" className="gw-h2 mt-4">
            Your <em>gate.</em>
          </h1>
        </div>
        <div className="mt-10">
          <SettingsPanel />
        </div>
      </div>
    </section>
  );
}
