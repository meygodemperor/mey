import { MeyButton, MeyPageChrome } from "@meymatrix/ui";

export default function Offline() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div className="flex w-full max-w-md flex-col items-center gap-4 text-center">
          <h1 className="text-2xl font-bold">You are offline.</h1>
          <p>The gate is quiet for now — your place in the twelve is safe on this device.</p>
          <MeyButton href="/">Back to start</MeyButton>
        </div>
      </section>
    </>
  );
}
