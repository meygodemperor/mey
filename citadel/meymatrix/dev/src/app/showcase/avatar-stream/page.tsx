import type { Metadata } from "next";
import { MeyShell } from "@meymatrix/ui";
import { AvatarStreamStage } from "@/components/showcase/avatar-stream/stage";
import "./stage.css";

export const metadata: Metadata = {
  title: "Avatar stream",
  description: "MeyAvatar Superhero Festival — live stream showcase mockup.",
  robots: { index: false, follow: false },
};

/**
 * The showcase mockup: a 16:9 broadcast slate for the MeyAvatar Superhero
 * Festival — paper ground, ink frames, the sun eye and the countdown.
 * Chromeless on purpose: no docs sidebar, no nav, so it reads fullscreen.
 */
export default function AvatarStreamPage() {
  return (
    <MeyShell element="sun" className="mey-stream-shell">
      <AvatarStreamStage />
    </MeyShell>
  );
}
