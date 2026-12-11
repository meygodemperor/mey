import { MeyButton, MeyPageChrome } from "@meymatrix/ui";

export default function Offline() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="hx-ground grid min-h-dvh place-items-center px-4 py-12">
        <div className="flex w-full max-w-md flex-col items-center gap-4 text-center">
          <h1 className="hx-headline text-3xl" style={{ color: "var(--mey-text)" }}>You are offline.</h1>
          <p style={{ color: "var(--mey-text-muted)" }}>
            Your supports and challenge ticks are safe on this device and will sync — minting impact — when you reconnect.
          </p>
          <MeyButton href="/">Back to the Heartbeat</MeyButton>
        </div>
      </section>
    </>
  );
}
