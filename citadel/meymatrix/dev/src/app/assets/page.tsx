import Link from "next/link";
import { MeyProvider } from "@meymatrix/ui/provider";
import { MeyCard } from "@meymatrix/ui/card";
import { MeyTag } from "@meymatrix/ui/tag";
import { MeyDivider } from "@meymatrix/ui/divider";

interface AssetLink {
  href: string;
  title: string;
  kind: string;
  blurb: string;
  accent: string;
}

const ASSETS: AssetLink[] = [
  {
    href: "/assets/klipperkiller",
    title: "KlipperKiller flyer",
    kind: "Flyer · A4",
    blurb: "Super Stylist — services, prices and contact.",
    accent: "#ff2d4b",
  },
  {
    href: "/assets/meycult",
    title: "MeyCult flyer",
    kind: "Flyer · A4",
    blurb: "Early access — the Unveil, 23 Oct 2026.",
    accent: "#22e06a",
  },
  {
    href: "/assets/meygateway-wordmark",
    title: "MeyGateway wordmark",
    kind: "Wordmark · 2×A4",
    blurb: "The MeyGateway lockup across two sheets, true size, with registration marks.",
    accent: "#9146ef",
  },
  {
    href: "/assets/sacrifice-stronghold",
    title: "Sacrifice Stronghold board",
    kind: "Board · 42x48 · 6×A4",
    blurb:
      "Sun over 1 Nagenoeg plus the 11 closest churches — outline emblems with name tags, black and white for coloring-in.",
    accent: "#ff4400",
  },
  {
    href: "/assets/meygateway-funding",
    title: "MeyGateway founding pack",
    kind: "Funding · 12×A4",
    blurb:
      "The gate, the founder, the twelve, the fund, the record and the deed — native black & white.",
    accent: "#ffffff",
  },
  {
    href: "/assets/meygateway-pamphlet",
    title: "MeyGateway pamphlet",
    kind: "Pamphlet · 2×A4 landscape",
    blurb:
      "Z-fold tri-fold: the gate and QRs, the twelve in fours of three, the founder — native black & white.",
    accent: "#ffffff",
  },
  {
    href: "/assets/meygateway-cover",
    title: "MeyGateway book cover",
    kind: "Book cover · 2×A4 landscape",
    blurb:
      "Cut-and-paste A5 panels: the billion, gate and lockup outside-front, the tagged gate outside-back, the twelve inside — native black & white.",
    accent: "#ffffff",
  },
  {
    href: "/assets/meygateway-cover-v2",
    title: "MeyGateway book cover v2",
    kind: "Book cover · A4 landscape",
    blurb:
      "Exterior cut-and-paste A5 panels: the billion, gate and lockup outside-front, MeyAvatar and the tagged gate outside-back — exports through a print PDF, never the print engine.",
    accent: "#ffffff",
  },
  {
    href: "/assets/five-rings",
    title: "The Book of Five Rings",
    kind: "Book · A4 landscape, 2×A5 per sheet",
    blurb:
      "Miyamoto Musashi's five books, full unabridged text in MeyAvatar voices: chapter eyes in black-and-white outline (Void under abyss + sky), sun-axial cover, fronts/backs duplex PDFs.",
    accent: "#ff4400",
  },
];

export const metadata = {
  title: "MeyMatrix — Assets",
  description: "Printable flyers, posters and cards generated from @meymatrix/ui.",
};

export default function AssetsIndex() {
  return (
    <MeyProvider element="style">
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "4rem 1.5rem" }}>
        <p style={{ fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", opacity: 0.6 }}>MeyMatrix</p>
        <h1 style={{ fontFamily: "var(--font-heading)", fontSize: "clamp(2rem, 6vw, 3rem)", lineHeight: 1, margin: "0.4rem 0 0.6rem", textTransform: "uppercase" }}>
          Assets
        </h1>
        <p style={{ maxWidth: 560, opacity: 0.75, lineHeight: 1.6 }}>
          Printable assets built on <code>@meymatrix/ui</code>. Each asset carries an
          export menu (PDF / PNG) and a black-and-white marker mode.
        </p>

        <MeyDivider style={{ margin: "2rem 0" }} />

        <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
          {ASSETS.map((a) => (
            <Link key={a.href} href={a.href} style={{ display: "block", color: "inherit", textDecoration: "none" }}>
              <MeyCard interactive className="h-full">
                <span
                  aria-hidden="true"
                  style={{
                    display: "inline-block",
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: a.accent,
                    marginBottom: 12,
                  }}
                />
                <h2 style={{ margin: 0, fontSize: "1.1rem", fontFamily: "var(--font-logo)", fontWeight: 700 }}>
                  {a.title}
                </h2>
                <div style={{ margin: "0.45rem 0 0" }}>
                  <MeyTag variant="outline">{a.kind}</MeyTag>
                </div>
                <p style={{ margin: "0.6rem 0 0", fontSize: 14, opacity: 0.75, lineHeight: 1.5 }}>{a.blurb}</p>
              </MeyCard>
            </Link>
          ))}
        </div>
      </main>
    </MeyProvider>
  );
}
