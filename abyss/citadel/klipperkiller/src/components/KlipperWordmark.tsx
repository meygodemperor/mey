export interface KlipperWordmarkProps {
  className?: string;
}

/**
 * KlipperKiller wordmark. `Klipper` wears the logo face (Chakra Petch), `Killer`
 * the Maname face — each split into tone runs: Kli/Kil purple, pp/le red,
 * er/r yellow (see `.kk-c-*` in globals.css).
 */
export default function KlipperWordmark({ className }: KlipperWordmarkProps) {
  return (
    <span
      className={className}
      aria-label="KlipperKiller"
      style={{ textTransform: "none", whiteSpace: "nowrap" }}
    >
      <span className="kk-mey kk-c-purple">Kli</span>
      <span className="kk-mey kk-c-red">pp</span>
      <span className="kk-mey kk-c-yellow">er</span>
      <span className="kk-killer kk-c-purple">Kil</span>
      <span className="kk-killer kk-c-red">le</span>
      <span className="kk-killer kk-c-yellow">r</span>
    </span>
  );
}
