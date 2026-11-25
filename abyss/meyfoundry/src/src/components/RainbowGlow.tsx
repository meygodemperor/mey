export default function RainbowGlow() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
      <div className="corner-glow corner-glow--tl" />
      <div className="corner-glow corner-glow--tr" />
      <div className="corner-glow corner-glow--bl" />
      <div className="corner-glow corner-glow--br" />
      <div className="corner-glow corner-glow--ct" />
    </div>
  );
}
