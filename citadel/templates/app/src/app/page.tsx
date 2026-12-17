import { MeyButton, MeyCard } from "@meymatrix/ui";

export default function Home() {
  return (
    <div className="mx-auto flex min-w-0 max-w-3xl flex-col gap-8 px-6 py-16">
      <MeyCard>
        <h1 className="text-3xl font-bold">MeyTemplate is live.</h1>
        <p className="mt-2">
          This page renders through <code>MeyShell theme="porcelain"</code> — the
          comic voice comes from the porcelain theme pack, not from a component
          fork. Swap the pack in globals.css and AppShell to re-skin the app.
        </p>
        <div className="mt-6 flex gap-3">
          <MeyButton>Primary</MeyButton>
          <MeyButton variant="outline">Outline</MeyButton>
        </div>
      </MeyCard>
    </div>
  );
}
