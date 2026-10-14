import type { Metadata } from "next";
import AwakenCountdownClient from "./CountdownClient";

export const metadata: Metadata = {
  title: "MeyGod Awaken — Countdown",
  description: "The hour approaches. MeyGod Awaken — Sun 4 Oct 2026, 16:00 SAST.",
  robots: { index: false, follow: false },
};

export default function AwakenCountdownPage() {
  return <AwakenCountdownClient />;
}
