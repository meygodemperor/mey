import type { ReactNode } from "react";
import {
  MeyEye,
  MeyGlyph,
  type MeyCoreElement,
  type MeyGatewayElement,
} from "@meymatrix/ui";

/** One printable A4 sheet in the pack. Always monochrome. */
export function Sheet({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={["asset-sheet", "gwf-sheet", className].filter(Boolean).join(" ")}
      data-mey-bw="true"
      role="document"
      aria-label={label}
    >
      <div className="asset-sheet__content gwf-content">{children}</div>
    </div>
  );
}

/** Top rule row: kicker left, meta right. */
export function Head({ kicker, meta }: { kicker: string; meta: string }) {
  return (
    <div className="gwf-head">
      <span className="gwf-kicker">{kicker}</span>
      <span className="gwf-meta">{meta}</span>
    </div>
  );
}

/** Bottom rule row, pinned to the foot of the page. */
export function Foot({ note, right }: { note: ReactNode; right?: ReactNode }) {
  return (
    <div className="gwf-foot">
      <span className="gwf-foot__note">{note}</span>
      {right ? <span className="gwf-foot__note">{right}</span> : null}
    </div>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return <span className="gwf-kicker">{children}</span>;
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="gwf-label">{children}</span>;
}

export function Rule({ thick = false }: { thick?: boolean }) {
  return <hr className={["gwf-rule", thick && "gwf-rule--thick"].filter(Boolean).join(" ")} />;
}

/** The named Seeding Reward, in its boxed block. */
export function RewardBlock({ name, detail }: { name: string; detail: string }) {
  return (
    <div className="gwf-reward">
      <span className="gwf-label">Seeding Reward</span>
      <p className="gwf-reward__name">{name}</p>
      <p className="gwf-reward__detail">{detail}</p>
    </div>
  );
}

/** One numbered element glyph — the record sheet's circleable cell. */
export function InterestGlyph({ element, n }: { element: MeyGatewayElement; n: number }) {
  return (
    <div className="gwf-interest">
      <div className="gwf-interest__glyph">
        <MeyGlyph element={element} fluid />
      </div>
      <span className="gwf-interest__n">{String(n).padStart(2, "0")}</span>
    </div>
  );
}

/** `$10,000,000` — no decimals, comma grouped. */
export function money(value: number): string {
  return `$${value.toLocaleString("en-US")}`;
}

/**
 * The centre eye of a QR, centred in the code's keep-out box.
 *
 * `MeyQR` sizes its eye overlay as a square and top-aligns the eye inside it,
 * so any element whose tight box is taller than wide (fire 1.32, lightning
 * 1.89) overflows downward and its art sits below the code's centre. This
 * wrapper centres the eye and caps it at the box, letting the SVG letterbox
 * instead of hang low.
 */
export function QrEye({ element }: { element: MeyCoreElement }) {
  return (
    <span className="gwf-qr-eye">
      <MeyEye element={element} emblem crop fluid />
    </span>
  );
}
