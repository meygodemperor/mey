import { StoneLink } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="relative z-10 mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="section-title">No such festival</h1>
      <p className="section-subtitle">That gathering isn't on the calendar.</p>
      <StoneLink href="/">Back to the fire</StoneLink>
    </main>
  );
}
