import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyFABSection } from "../src/fabs/MeyFABSection";
import { MeyProvider } from "../src/provider/MeyProvider";

describe("MeyFABSection", () => {
  it("renders nothing when there are no items", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyFABSection items={[]} />
      </MeyProvider>,
    );
    expect(html).toBe("");
  });

  it("renders desktop pills with per-item accents", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyFABSection
          items={[
            { id: "forge", label: "Forge quest", icon: "plus", color: "water" },
            { id: "done", label: "Mark done", icon: "check", color: "air" },
          ]}
        />
      </MeyProvider>,
    );
    expect(html).toContain("data-mey-fab-section");
    expect(html).toContain("Forge quest");
    expect(html).toContain("Mark done");
    // Pill text rides the item label; accents land inline per button.
    expect(html).toContain("mey-action-button--pill");
    expect(html).toContain("mey-action-button--md");
    expect(html).toContain("background-color:#0066ff");
    expect(html).toContain("background-color:#22e06a");
  });

  it("links items with href as anchors", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyFABSection
          items={[{ id: "forge", label: "Forge quest", icon: "plus", href: "/quests/forge" }]}
        />
      </MeyProvider>,
    );
    expect(html).toContain('<a href="/quests/forge"');
  });

  it("resolves the voice from the provider", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyFABSection items={[{ id: "forge", label: "Forge quest", icon: "plus" }]} />
      </MeyProvider>,
    );
    expect(html).toContain('data-element="water"');
  });
});
