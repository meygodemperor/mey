import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyActionCard } from "../src/components/MeyActionCard";
import { MeyProvider } from "../src/provider/MeyProvider";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("MeyActionCard", () => {
  it("renders eye, kicker, title and actions on the MeyCard frame", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyActionCard
          eye={<span data-testid="eye" />}
          kicker="Mon 14 Dec"
          title="First light"
          actions={<button type="button">Edit</button>}
        />
      </MeyProvider>,
    );
    expect(html).toContain("data-mey-card");
    expect(html).toContain("data-mey-action-card");
    expect(html).toContain("mey-action-card__kicker");
    expect(html).toContain("Mon 14 Dec");
    expect(html).toContain("First light");
    expect(html).toContain("Edit");
    expect(html).not.toContain('data-selected="true"');
    expect(html).not.toContain('role="button"');
  });

  it("omits eye and kicker entirely when not provided (no variants)", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyActionCard title="Bare card" />
      </MeyProvider>,
    );
    expect(html).toContain("Bare card");
    expect(html).not.toContain("mey-action-card__eye");
    expect(html).not.toContain("mey-action-card__kicker");
    expect(html).not.toContain("mey-action-card__actions");
  });

  it("selected + onSelect exposes button semantics and current state", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyActionCard title="Chosen" selected onSelect={() => {}} />
      </MeyProvider>,
    );
    expect(html).toContain('data-selected="true"');
    expect(html).toContain('data-selectable="true"');
    expect(html).toContain('role="button"');
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('tabindex="0"');
  });

  it("selectable cards carry mobile tap hygiene (no click delay, no tap flash)", () => {
    // Regression: on touch the :active dip flashes too briefly or not at
    // all, and the tap's action hides the card before the press paints.
    // The press state is data-driven, but the tap still needs
    // manipulation (no double-tap-zoom click delay) and no grey flash.
    const css = read("../src/components/mey-action-card.css");
    expect(css).toContain("touch-action: manipulation");
    expect(css).toContain("-webkit-tap-highlight-color: transparent");
  });
});
