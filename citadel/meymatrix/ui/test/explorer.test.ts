import { describe, expect, it } from "vitest";
import { MEYMATRIX_EXPLORER } from "../src/explorer/registry";

describe("explorer test harness", () => {
  it("gives every entry a test render", () => {
    for (const entry of MEYMATRIX_EXPLORER) {
      expect(entry.renderTest, `${entry.id} needs renderTest`).toBeTypeOf("function");
    }
  });

  it("uses only known control kinds", () => {
    const kinds = new Set(["element", "select", "elements", "number", "boolean", "color"]);
    for (const entry of MEYMATRIX_EXPLORER) {
      for (const prop of entry.props ?? []) {
        if (prop.control) {
          expect(kinds.has(prop.control.kind), `${entry.id}.${prop.name} control`).toBe(true);
        }
      }
    }
  });

  it("tags a control for every settable prop except callbacks and chrome", () => {
    const untaggable = new Set(["onChange", "label", "className", "style", "href", "value", "defaultValue", "hrefs", "activeHref", "rightSlot", "statusbar", "children", "nav", "footer", "left", "center", "right", "bottom", "layout", "onLayoutChange"]);
    for (const entry of MEYMATRIX_EXPLORER) {
      for (const prop of entry.props ?? []) {
        // Only scalar props are control-taggable: ReactNode/object slots
        // and on* callbacks have no harness control. The registry must tag
        // every scalar (MeyElement/number/boolean/string) prop.
        const scalar = ["MeyElement", "number", "boolean", "string"].includes(prop.type ?? "");
        if (scalar && !untaggable.has(prop.name)) {
          expect(prop.control, `${entry.id}.${prop.name} needs a control`).toBeDefined();
        }
      }
    }
  });

  it("lists tuning sections on the chrome components", () => {
    const customized = MEYMATRIX_EXPLORER.filter((e) => e.customize);
    expect(customized.map((e) => e.id).sort()).toEqual(["MeyButton", "MeyCard"]);
    for (const entry of customized) {
      expect(entry.customize!.sections.length).toBeGreaterThan(0);
      for (const section of entry.customize!.sections) {
        expect(section.title.length).toBeGreaterThan(0);
        for (const knob of section.knobs) {
          expect(knob.min, `${entry.id} ${knob.key} range`).toBeLessThan(knob.max);
        }
      }
    }
  });
});
