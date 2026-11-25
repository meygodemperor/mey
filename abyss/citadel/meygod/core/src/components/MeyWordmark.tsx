"use client";

/** MeyGOD wordmark, original canon: "Mey" in Chakra Petch black, "GOD" in
 * Ruthless Wreckin blood-red — inline, one line. Geometry (scale / overlap /
 * spacing / glow) is driven by the --hero-* and --mark-glow CSS vars. */
export default function MeyWordmark({ className = "" }: { className?: string; glow?: string }) {
  return (
    <span className={`wordmark ${className}`}>
      <span className="wordmark-mey">Mey</span>
      <span className="wordmark-god">GOD</span>
    </span>
  );
}
