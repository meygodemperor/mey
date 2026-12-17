import { MeyButton, MeyEye, MeyPageChrome } from "@meymatrix/ui";

export default function Offline() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div className="flex w-full max-w-md flex-col items-center gap-4 text-center">
          <div className="halo-aura grid place-items-center rounded-full p-8">
            <MeyEye element="halo" size={56} crop label="MeyHalo lantern, dimmed" />
          </div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight uppercase">The signal is out.</h1>
          <p style={{ color: "var(--mey-text-muted)" }}>
            You&apos;ve lost the coast&apos;s signal — but the watch keeps, and anything you read here stays
            readable. Reconnect and the lamps answer again.
          </p>
          <MeyButton href="/">Back to the Watch</MeyButton>
        </div>
      </section>
    </>
  );
}
