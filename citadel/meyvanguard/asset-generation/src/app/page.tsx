import Link from "next/link";

export default function AssetGenerationHome() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        background: "#140309",
        color: "#fbe9ef",
        padding: "3rem 1.5rem",
        textAlign: "center",
      }}
    >
      <p
        style={{
          fontSize: "0.7rem",
          letterSpacing: "0.3em",
          textTransform: "uppercase",
          color: "#ff8ab5",
        }}
      >
        MeyVanguard · Asset Generation
      </p>
      <h1 style={{ fontSize: "2rem", fontWeight: 800 }}>Field Documents</h1>
      <Link
        href="/deedoffoundation"
        style={{
          display: "inline-flex",
          alignItems: "center",
          border: "1px solid #ff0066",
          borderRadius: "8px",
          padding: "0.75rem 1.5rem",
          color: "#fbe9ef",
          textDecoration: "none",
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          fontSize: "0.8rem",
        }}
      >
        Open Deed of Foundation →
      </Link>
      <Link
        href="/donations"
        style={{
          display: "inline-flex",
          alignItems: "center",
          border: "1px solid #ff0066",
          borderRadius: "8px",
          padding: "0.75rem 1.5rem",
          color: "#fbe9ef",
          textDecoration: "none",
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          fontSize: "0.8rem",
        }}
      >
        Open Donation Record →
      </Link>
      <Link
        href="/business-card"
        style={{
          display: "inline-flex",
          alignItems: "center",
          border: "1px solid #ff0066",
          borderRadius: "8px",
          padding: "0.75rem 1.5rem",
          color: "#fbe9ef",
          textDecoration: "none",
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          fontSize: "0.8rem",
        }}
      >
        Open Business Card →
      </Link>
      <Link
        href="/poster"
        style={{
          display: "inline-flex",
          alignItems: "center",
          border: "1px solid #ff0066",
          borderRadius: "8px",
          padding: "0.75rem 1.5rem",
          color: "#fbe9ef",
          textDecoration: "none",
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          fontSize: "0.8rem",
        }}
      >
        Open Vote Poster →
      </Link>
      <Link
        href="/wallpaper-vote"
        style={{
          display: "inline-flex",
          alignItems: "center",
          border: "1px solid #ff0066",
          borderRadius: "8px",
          padding: "0.75rem 1.5rem",
          color: "#fbe9ef",
          textDecoration: "none",
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          fontSize: "0.8rem",
        }}
      >
        Open Vote Wallpaper →
      </Link>
      <Link
        href="/pamphlet"
        style={{
          display: "inline-flex",
          alignItems: "center",
          border: "1px solid #ff0066",
          borderRadius: "8px",
          padding: "0.75rem 1.5rem",
          color: "#fbe9ef",
          textDecoration: "none",
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          fontSize: "0.8rem",
        }}
      >
        Open Pamphlet →
      </Link>
      <Link
        href="/wallpaper-desktop"
        style={{
          display: "inline-flex",
          alignItems: "center",
          border: "1px solid #ff0066",
          borderRadius: "8px",
          padding: "0.75rem 1.5rem",
          color: "#fbe9ef",
          textDecoration: "none",
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          fontSize: "0.8rem",
        }}
      >
        Open Desktop Wallpaper →
      </Link>
    </main>
  );
}
