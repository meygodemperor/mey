import { MeyEye, MeyCultName, MeyCryptoName, MeyGlyphFrieze, MeyQR } from "@meymatrix/ui";
import { getCultLore, type MeyCultCanon } from "@meymatrix/ui/meycult";
import { raffleCodePlaceholder } from "./raffle";

export interface GoldenTicketProps {
  cult: MeyCultCanon;
  code: string;
}

/**
 * GoldenTicket — the Wonka-style raffle band across the bottom of the sheet.
 * The cult's eye + details + a QR (with the printed code beneath) + the prize,
 * flanked by vertical glyph rails. Scanning the QR lands on
 * `/occult/ticket?code=<code>`; enter the code there to claim.
 */
export function GoldenTicket({ cult, code }: GoldenTicketProps) {
  const lore = getCultLore(cult.id);
  const shown = code || raffleCodePlaceholder(cult.name);
  return (
    <div className="gticket" role="group" aria-label={`Golden ticket — ${cult.name}`}>
      <div className="gticket__eye">
        <MeyEye element={cult.element} emblem crop accent={cult.color} glow={false} fluid />
      </div>

      <div className="gticket__body">
        <span className="gticket__eyebrow">Golden Ticket · one winner per cult</span>
        <MeyCultName name={cult.name} color={cult.color} className="gticket__name" />
        <p className="gticket__facts">
          <b>{cult.crypto}</b> · {cult.primary.label}
        </p>
        <p className="gticket__creed">“{lore.creed}”</p>
      </div>

      <div className="gticket__qr">
        <MeyQR
          url={`https://meycult.com/occult/ticket?code=${encodeURIComponent(shown)}`}
          element={cult.element}
          fg="#111111"
          size={96}
          eye={<MeyEye element={cult.element} emblem crop accent={cult.color} glow={false} fluid />}
          label={`${cult.name} ticket — scan to claim`}
        />
        <code className="gticket__qr-code">{shown}</code>
      </div>

      <MeyGlyphFrieze
        count={12}
        size={7}
        color="#22e06a"
        orientation="vertical"
        className="gticket__rail"
      />

      <div className="gticket__prize">
        <span className="gticket__prize-win">Win</span>
        <strong className="gticket__prize-num">4,444,444</strong>
        <MeyCryptoName crypto={cult.crypto} color={cult.color} className="gticket__prize-unit" />
      </div>

      <MeyGlyphFrieze
        count={12}
        size={7}
        color="#22e06a"
        orientation="vertical"
        className="gticket__rail"
      />
    </div>
  );
}
