import { MeyEye, MeyWordmark } from "@meymatrix/ui";
import { ENTERPRISES, type Enterprise } from "@gateway/lib/enterprises";
import { Foot, Head, Label, RewardBlock, Sheet, money } from "./parts";

function DetailBlock({ enterprise }: { enterprise: Enterprise }) {
  const position = ENTERPRISES.indexOf(enterprise);
  const n = String(position + 1).padStart(2, "0");
  // Alternates on the global index, exactly like the site — 01 left, 02 right.
  const side = position % 2 === 0 ? "left" : "right";
  // Print-only override: the founding round reads as the restoration call.
  const foundingRound =
    enterprise.element === "tree" ? "Restore the first site." : enterprise.foundingRound;

  return (
    <section className="gwf-block" data-side={side}>
      <div className="gwf-block__head">
        <span className="gwf-meta">
          {n} / 12 · {enterprise.layer}
        </span>
        <span className="gwf-meta">12% equity</span>
      </div>

      <div className="gwf-block__name">
        <MeyWordmark element={enterprise.element} name={enterprise.suffix} />
      </div>

      <hr className="gwf-block__rule" />

      <div className="gwf-block__cols">
        <div className="gwf-block__text">
          <div className="gwf-mv">
            <Label>First Mission</Label>
            <p>{enterprise.mission}</p>
          </div>

          <div className="gwf-mv">
            <Label>Vision</Label>
            <p>{enterprise.vision}</p>
          </div>

          <p className="gwf-pitch">{enterprise.pitch}</p>

          <div className="gwf-founding">
            <Label>Founding round</Label>
            <p>{foundingRound}</p>
            <div className="gwf-equity">
              12% equity · {money(enterprise.raise)} founding raise
            </div>
          </div>

          <RewardBlock
            name={enterprise.seedingReward}
            detail={enterprise.seedingRewardDetail}
          />
        </div>

        <div className="gwf-block__eye">
          <MeyEye element={enterprise.element} emblem crop fluid />
        </div>
      </div>
    </section>
  );
}

/** Sheets 4–9 — two enterprises per sheet, in canonical order. */
export function GatewayDetailSheet({
  enterprises,
  index,
}: {
  enterprises: readonly [Enterprise, Enterprise];
  index: number;
}) {
  return (
    <Sheet label={`MeyGateway — The Twelve in depth ${index} of 6`}>
      <Head kicker="The Twelve in depth" meta={`${index} / 6`} />

      <div className="gwf-detail">
        {enterprises.map((enterprise) => (
          <DetailBlock key={enterprise.element} enterprise={enterprise} />
        ))}
      </div>

      <Foot note="MeyGateway · Founding Fund" right={`${index} / 6`} />
    </Sheet>
  );
}

export default GatewayDetailSheet;
