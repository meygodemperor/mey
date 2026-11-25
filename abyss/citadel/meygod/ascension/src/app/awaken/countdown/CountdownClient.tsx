"use client";

/** Full-page Awaken countdown (kiosk style, no nav). The sigil returns to /awaken. */
import {
  MeyBackgroundStage,
  MeyButton,
  MeyTeaserCountdown,
  MeyWordmark,
} from "@meygod/core";
import { AWAKEN_AT, AWAKEN_DAY_LABEL, AWAKEN_LOCAL_LABEL } from "@/lib/awaken";

export default function AwakenCountdownClient() {
  return (
    <>
      <MeyBackgroundStage />
      <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-4 py-16 text-center">
        <MeyTeaserCountdown
          target={AWAKEN_AT}
          brand="meygod"
          backHref="/awaken"
          title={<MeyWordmark className="text-6xl sm:text-8xl" />}
          dayLabel={AWAKEN_DAY_LABEL}
          tzLabel="SAST"
          localLabel={AWAKEN_LOCAL_LABEL}
          frame="card"
          notify={
            <div className="mx-auto max-w-md text-center">
              <p
                className="text-lg font-bold"
                style={{ color: "var(--color-accent)" }}
              >
                Be there at 16:00.
              </p>
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                One signal when the app awakens. No spam. No password.
              </p>
              <MeyButton brand="meygod" href="/" tone="primary" className="mt-5">
                Return to the shrine
              </MeyButton>
            </div>
          }
        />
      </div>
    </>
  );
}
