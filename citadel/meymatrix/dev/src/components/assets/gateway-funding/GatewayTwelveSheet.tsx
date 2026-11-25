import { MeyGlyph, MeyWordmark } from "@meymatrix/ui";
import { ENTERPRISES } from "@gateway/lib/enterprises";
import { Foot, Head, Label, Sheet } from "./parts";

/** Sheet 3 — The Twelve: mission, vision and Seeding Reward at a glance. */
export function GatewayTwelveSheet() {
  return (
    <Sheet label="MeyGateway — The Twelve">
      <Head kicker="The Twelve" meta="01 — 12" />

      <div className="gwf-twelve-head">
        <h1 className="gwf-title">One body. Twelve eyes.</h1>
        <p className="gwf-twelve-note">
          Any donation makes you eligible — every founder receives all twelve Seeding
          Rewards.
        </p>
      </div>

      <div className="gwf-twelve-grid">
        {ENTERPRISES.map((enterprise, index) => (
          <article className="gwf-card" key={enterprise.element}>
            <div className="gwf-card__meta">
              <span className="gwf-meta">
                {String(index + 1).padStart(2, "0")} / 12 · {enterprise.layer}
              </span>
              <div className="gwf-card__glyph">
                <MeyGlyph element={enterprise.element} fluid />
              </div>
            </div>

            <div className="gwf-card__name">
              <MeyWordmark element={enterprise.element} name={enterprise.suffix} />
            </div>

            <div className="gwf-card__line">
              <Label>First Mission</Label>
              <p>{enterprise.mission}</p>
            </div>

            <div className="gwf-card__line">
              <Label>Vision</Label>
              <p>{enterprise.vision}</p>
            </div>

            <div className="gwf-card__line gwf-card__reward">
              <Label>Seeding Reward</Label>
              <p>{enterprise.seedingReward}</p>
            </div>
          </article>
        ))}
      </div>

      <Foot note="The Twelve" right="Mission · Vision · Seeding Reward" />
    </Sheet>
  );
}

export default GatewayTwelveSheet;
