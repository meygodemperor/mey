import { StoneLink } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="relative z-10 mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="section-title">Lost in the crawl</h1>
      <p className="section-subtitle">That road isn&apos;t on the map.</p>
      <StoneLink href="/">Back to the altar</StoneLink>
    </main>
  );
}
