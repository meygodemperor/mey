import Link from "next/link";

export default function NotFound() {
  return (
    <div className="section--hero">
      <h1 className="text-6xl font-bold mb-4" style={{ fontFamily: "var(--font-logo)" }}>
        <span style={{ color: "var(--color-text)" }}>404</span>
      </h1>
      <p className="text-text-muted text-lg mb-8">You have wandered from the path. Turn back — the summit awaits.</p>
      <Link
        href="/"
        className="inline-block rounded-lg p-[2px] hover:scale-[1.02] transition-all"
        style={{ background: "linear-gradient(135deg, #ff0606, #ff3939)" }}
      >
        <span
          className="block font-bold tracking-wider rounded-[6px] px-6 py-2 text-sm"
          style={{
            background: "linear-gradient(135deg, #0d0303, #5c0d0d)",
            color: "#ffffff",
          }}
        >
          Return to the Path
        </span>
      </Link>
    </div>
  );
}
