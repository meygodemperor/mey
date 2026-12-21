/**
 * ManifestStagePlaceholder — a blank stage seat of the manifest sun axial
 * (Prototype / Optimise / Style / Manifest / Plan / Debug). Tools (abyss)
 * carries the real recipes shelf; these seats stay quiet until their work
 * lands. Plan is the home for manifest work that isn't a recipe.
 */
import { MeyCard, MeyEye, type MeyGatewayElement } from "@meymatrix/ui";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import { manifestStageNeighbors } from "@/components/seat/SeatTabs";

export default function ManifestStagePlaceholder({
  element,
  stage,
  slug = stage.toLowerCase(),
  blurb,
}: {
  element: MeyGatewayElement;
  stage: string;
  /** Route slug under /manifest when it differs from the stage label (Manifest stage lives at /manifest/build). */
  slug?: string;
  blurb: string;
}) {
  return (
    <section className="av-section-tight" style={{ paddingBottom: 0 }}>
      <div className="av-container grid gap-6">
        <SeatSlugHeader
          title={stage}
          centerHref="/manifest"
          {...manifestStageNeighbors(`/manifest/${slug}`)}
          eyes={[
            { element: "earth", label: "Manifest", href: "/manifest" },
            { element, label: stage, href: `/manifest/${slug}` },
          ]}
        />
        <MeyCard element="sun" className="mx-auto w-full max-w-md text-center">
          <div className="grid justify-items-center gap-4 py-4">
            <span className="block h-20 w-20" aria-hidden="true">
              <MeyEye element={element} fluid crop centerPupil label="" />
            </span>
            <p className="av-body m-0 max-w-[38ch] text-balance">{blurb}</p>
          </div>
        </MeyCard>
      </div>
    </section>
  );
}
