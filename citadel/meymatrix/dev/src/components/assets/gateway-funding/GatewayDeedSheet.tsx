import { MeyEye, MeyQR, MeyWordmark } from "@meymatrix/ui";
import { QrEye, Sheet } from "./parts";

const DECLARATION =
  "We, the undersigned, being registered voters in South Africa, hereby confirm that we support the founding and registration of the political party MeyVanguard (Abbreviation: MEYVANGD) in terms of Section 15 of the Electoral Commission Act, 1996.";

const ROWS = 12;

/**
 * Sheet 12 — Deed of Foundation.
 *
 * A monochrome rebuild of the MeyVanguard party-registration sheet, using the
 * abyss element only (no `@meyvanguard/core` / `@meygod/core`). It is the
 * reference for the later MeyVanguard swap: same masthead, statute,
 * declaration and 12-row signature ledger, on white with black rules.
 */
export function GatewayDeedSheet() {
  return (
    <Sheet label="MeyVanguard — Deed of Foundation">
      <div className="gwf-deed">
        <div className="gwf-deed-masthead">
          <div className="gwf-deed-qr">
            <MeyQR
              url="https://meyvanguard.com"
              element="abyss"
              eye={<QrEye element="abyss" />}
              fg="#111111"
              bg="#ffffff"
              plaque={null}
              sigilModules={15}
              style="standard"
              size={124}
            />
            <span className="gwf-qr-caption">meyvanguard.com</span>
          </div>

          <div className="gwf-deed-sigil">
            <MeyEye element="abyss" emblem crop fluid />
          </div>

          <div className="gwf-deed-wordwrap">
            <span className="gwf-deed-chip colorable">MEYVANGD</span>
            <span className="gwf-deed-wordmark">
              <MeyWordmark element="abyss" name="Vanguard" />
            </span>
          </div>

          <span className="gwf-deed-creed">Decentralised Democracy</span>
        </div>

        <div className="gwf-deed-statute">
          <h1>Electoral Commission</h1>
          <h2>The Deed of Foundation of a Party</h2>
          <p>
            In terms of Section 15 of the Electoral Commission Act, 1996 (Act 51 of 1996)
          </p>
        </div>

        <div className="gwf-deed-declare">
          <p>“{DECLARATION}”</p>
          <div className="gwf-deed-fields">
            <div className="gwf-deed-field">
              Founding Meeting Location:
              <span className="gwf-deed-fill colorable" />
            </div>
            <div className="gwf-deed-field gwf-deed-field--date">
              Date:
              <span className="gwf-deed-fill colorable" />
            </div>
          </div>
        </div>

        <div className="gwf-deed-ledger">
          <div className="gwf-deed-row gwf-deed-row--head">
            <div>No.</div>
            <div>Full Name &amp; Surname</div>
            <div>13-Digit SA ID Number</div>
            <div>Signature</div>
          </div>

          {Array.from({ length: ROWS }, (_, row) => (
            <div className="gwf-deed-row" key={row}>
              <div className="gwf-deed-no">{String(row + 1).padStart(2, "0")}</div>
              <div />
              <div />
              <div />
            </div>
          ))}
        </div>

        <div className="gwf-deed-foot">
          <div className="gwf-deed-brand">
            <MeyWordmark element="abyss" name="Vanguard" />
            <span className="gwf-deed-mail">info@meyvanguard.com</span>
          </div>
          <span className="gwf-deed-page">Page _____ of _____</span>
        </div>
      </div>
    </Sheet>
  );
}

export default GatewayDeedSheet;
