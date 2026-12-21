import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyEye, CENTER_PUPIL_DIAMETER_FRACTION, eyeDeadBelowFraction } from "../src/eye/MeyEye";
import { ELEMENTS } from "../src/elements";
import { emblemSpec } from "../src/emblems";
import { MeyEyeTag } from "../src/eye/MeyEyeTag";
import { MeyProvider } from "../src/provider/MeyProvider";
import { MeyGateway } from "../src/gateway/MeyGateway";

describe("MeyEyeTag", () => {
  it("inherits the enclosing eye's element, and an explicit element wins", () => {
    const sunEye = renderToStaticMarkup(
      <MeyProvider element="fire">
        <MeyEye element="sun" bottomTag={<MeyEyeTag>Inherited</MeyEyeTag>} />
      </MeyProvider>,
    );
    expect(sunEye).toContain("--background:#faf8f6");
    expect(sunEye).not.toContain("--background:#0d0505");

    const fireTag = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEye element="sun" bottomTag={<MeyEyeTag element="fire">Override</MeyEyeTag>} />
      </MeyProvider>,
    );
    expect(fireTag).toContain("--background:#0d0505");
  });

  it("carries variant, size and rotation hooks", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEyeTag variant="ink" size="lg" rotate={-2}>
          Avatar
        </MeyEyeTag>
      </MeyProvider>,
    );
    expect(html).toContain("mey-eye-tag--ink");
    expect(html).toContain("mey-eye-tag--lg");
    expect(html).toContain("--mey-eye-tag-tilt:-2deg");
    expect(html).not.toContain("transform:rotate(-2deg)");
    expect(html).toContain("Avatar");
  });

  it("MeyEye glow prop sets --mey-eye-glow var (no inline filter)", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEye element="sun" glow="#ff4400" />
      </MeyProvider>,
    );
    expect(html).toContain("--mey-eye-glow:drop-shadow(0 0 12px #ff4400)");
    expect(html).not.toContain("filter:drop-shadow(0 0 12px #ff4400)");
    const plain = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEye element="sun" />
      </MeyProvider>,
    );
    expect(plain).not.toContain("--mey-eye-glow:");
  });
});

describe("MeyEye exchange foil", () => {
  it("paints the exchange surround as an animated gold foil sweep", () => {
    const html = renderToStaticMarkup(<MeyEye element="exchange" />);
    // Gold-foil recipe: repeating metallic gold base + specular sweep + vignette.
    expect(html).toContain('id="mey-foil-exchange-base"');
    expect(html).toContain('fill="url(#mey-foil-exchange-base)"');
    expect(html).toContain('spreadMethod="repeat"');
    expect(html).toContain('fill="url(#mey-foil-exchange-sheen)"');
    expect(html).toContain('id="mey-foil-exchange-vig"');
    expect(html).toContain("<animateTransform");
    expect(html).toContain("260 278");
    expect(html).toContain('dur="6.6s"');
    expect(html).toContain('dur="2.2s"');
    // Hue stays gold: no prismatic stops anywhere in the foil stack.
    expect(html).not.toContain('stop-color="#8be9e0"');
  });

  it("leaves other elements solid, and an explicit accent override wins", () => {
    const sun = renderToStaticMarkup(<MeyEye element="sun" />);
    expect(sun).not.toContain("mey-foil-");
    const overridden = renderToStaticMarkup(<MeyEye element="exchange" accent="#ff0000" />);
    expect(overridden).not.toContain("mey-foil-");
    expect(overridden).toContain('fill="#ff0000"');
  });

  it("foil flag opts any eye in, and exchange out, in the element's own shades", () => {
    const sunFoil = renderToStaticMarkup(<MeyEye element="sun" foil />);
    expect(sunFoil).toContain('id="mey-foil-sun-base"');
    // Sun accent #ff4400 shaded toward black — the foil rides sun's hue.
    expect(sunFoil).toContain('stop-color="#bd3200"');
    const exchangeSolid = renderToStaticMarkup(<MeyEye element="exchange" foil={false} />);
    expect(exchangeSolid).not.toContain("mey-foil-");
    expect(exchangeSolid).toContain('fill="#d8ac24"');
  });
});

describe("MeyEye tag slots", () => {
  it("renders a top and bottom slot against the emblem's tight box", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEye
          element="sun"
          topTag={<MeyEyeTag variant="solid">Hero</MeyEyeTag>}
          bottomTag={<MeyEyeTag variant="accent">Avatar</MeyEyeTag>}
        />
      </MeyProvider>,
    );
    expect(html).toContain("mey-eye__tag--top");
    expect(html).toContain("mey-eye__tag--bottom");
    expect(html).toContain("--eye-tag-left:");
    expect(html).toContain("--eye-tag-top:");
    expect(html).toContain("--eye-tag-bottom:");
    expect(html).toContain("Hero");
    expect(html).toContain("Avatar");
  });

  it("leaves the markup untouched when no tags are passed", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyEye element="sun" />
      </MeyProvider>,
    );
    expect(html).not.toContain("mey-eye__tag");
    expect(html).not.toContain("--eye-tag-left:");
  });
});

describe("MeyGateway tags", () => {
  it("passes per-seat tag slots through, and leaves other seats bare", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyGateway
          width={444}
          tags={(element) =>
            element === "sun"
              ? { bottomTag: <MeyEyeTag>Sun seat</MeyEyeTag> }
              : undefined
          }
        />
      </MeyProvider>,
    );
    expect(html).toContain("Sun seat");
    expect((html.match(/mey-eye__tag--bottom/g) ?? []).length).toBe(1);
    expect((html.match(/mey-eye__tag--top/g) ?? []).length).toBe(0);
  });
});

describe("MeyEye centerPupil", () => {
  it("draws the cropped emblem translated so the pupil centers in a square box", () => {
    const html = renderToStaticMarkup(<MeyEye element="water" crop centerPupil fluid label="" />);
    expect(html).toContain("mey-eye__pupil-centered");
    expect(html).toContain("aspect-ratio:1 / 1");
    expect(html).toMatch(/transform:translate\(-[\d.]+%, -[\d.]+%\)/);
    // Pupil fractions exposed for containers that anchor content to the pupil.
    expect(html).toContain("--eye-pupil-y:");
    expect(html).toContain("--eye-frame-ratio:");
    // Dead-space term for containers tucking content under the emblem.
    expect(html).toContain("--eye-dead-below:");
  });

  it("yields the pinned pupil-diameter fraction for every element", () => {
    expect(CENTER_PUPIL_DIAMETER_FRACTION).toBe(0.31);
    for (const { id } of ELEMENTS) {
      const html = renderToStaticMarkup(<MeyEye element={id} crop centerPupil fluid label="" />);
      const widthPct = Number(html.match(/mey-eye__pupil-centered[^>]*width:([\d.]+)%/)?.[1]);
      const spec = emblemSpec(id);
      const vbw = Number(spec.tightViewBox.split(" ")[2]);
      // Pupil diameter as a fraction of the box width, from the markup:
      // artwork width% × (pupil diameter / frame width).
      const diameterFraction = (widthPct / 100) * ((2 * spec.pupil.r) / vbw);
      expect(diameterFraction, id).toBeCloseTo(CENTER_PUPIL_DIAMETER_FRACTION, 6);
    }
  });

  it("dead-below fractions reproduce the old per-element title offsets (44px box)", () => {
    // Parity pin: these are the values the deleted :has hacks hardcoded
    // for the mandala card title in its 2.75rem (44px) eye box.
    expect(eyeDeadBelowFraction("water", true) * 44).toBeCloseTo(10.2, 1);
    expect(eyeDeadBelowFraction("sky", true) * 44).toBeCloseTo(11.4, 1);
    expect(eyeDeadBelowFraction("abyss", true) * 44).toBeCloseTo(2.9, 1);
    expect(eyeDeadBelowFraction("earth", true) * 44).toBeCloseTo(3.8, 1);
  });

  it("off by default — no centered layer, frame aspect kept", () => {
    const html = renderToStaticMarkup(<MeyEye element="water" crop fluid label="" />);
    expect(html).not.toContain("mey-eye__pupil-centered");
  });
});

describe("MeyEye numeric sizing", () => {
  it("uses a definite px width capped by max-width, never a percentage min() width", () => {
    // A percentage width inside a shrink-to-fit wrapper collapses to 0x0
    // (loop-test round 1: eye vanished inside a plain div).
    const html = renderToStaticMarkup(<MeyEye element="sun" size={150} />);
    expect(html).toMatch(/width:[\d.]+px/);
    expect(html).toContain("max-width:100%");
    expect(html).not.toContain("width:min(");
  });
});
