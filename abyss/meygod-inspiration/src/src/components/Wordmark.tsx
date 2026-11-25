"use client";

/** MeyGOD wordmark, original canon: "Mey" in Chakra Petch black, "GOD" in
 * Ruthless Wreckin blood-red — inline, one line. */
export default function Wordmark({ className = "" }: { className?: string; glow?: string }) {
  return (
    <span className={`wordmark ${className}`}>
      <span className="wordmark-mey">Mey</span>
      <span className="wordmark-god">GOD</span>
    </span>
  );
}
