import { MeyWordmark } from "@meymatrix/ui";
import { ENTERPRISES } from "@gateway/lib/enterprises";
import { Foot, InterestGlyph, Sheet } from "./parts";

const ROWS = 12;

/** `01 MeyAgency` — derived, so the key can never drift from the twelve. */
const KEY = ENTERPRISES.map(
  (enterprise, index) => `${String(index + 1).padStart(2, "0")} ${enterprise.name}`,
);

/** Sheet 11 — Founding Fund Record: name, email, amount, twelve interests. */
export function GatewayRecordSheet() {
  return (
    <Sheet label="MeyGateway — Founding Fund Record">
      <div className="gwf-record-head">
        <MeyWordmark element="way" />
        <div>
          <h1 className="gwf-record-title">Founding Fund Record</h1>
          <p className="gwf-record-sub">One pool. All twelve.</p>
        </div>
      </div>

      <p className="gwf-record-instruction">
        Record full name, email and amount in black pen. Mark the enterprises that call to
        you — every founder receives all twelve Seeding Rewards.
      </p>

      <div className="gwf-record-table">
        <div className="gwf-record-row gwf-record-row--head">
          <div>No.</div>
          <div>Full Name</div>
          <div>Email</div>
          <div>Amount</div>
          <div>Enterprises of interest</div>
        </div>

        {Array.from({ length: ROWS }, (_, row) => (
          <div className="gwf-record-row" key={row}>
            <div className="gwf-record-no">{String(row + 1).padStart(2, "0")}</div>
            <div />
            <div />
            <div className="gwf-record-amount" />
            <div className="gwf-record-interests">
              {ENTERPRISES.map((enterprise, index) => (
                <InterestGlyph
                  key={enterprise.element}
                  element={enterprise.element}
                  n={index + 1}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="gwf-record-key">
        {KEY.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>

      <p className="gwf-record-rule">All founders receive all twelve Seeding Rewards.</p>

      <Foot note="meygateway.meygod.com" right="discord.gg/ySWyHwdW2" />
    </Sheet>
  );
}

export default GatewayRecordSheet;
