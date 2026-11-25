import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyProvider, getElementTheme, type MeyGatewayElement } from "@meymatrix/ui";
import { MeyAvatarEyePicker } from "../src/components/avatar/MeyAvatarEyePicker";
import { MeyAvatarDatePicker } from "../src/components/avatar/MeyAvatarDatePicker";
import { MeyAvatarCalendarPicker } from "../src/components/avatar/MeyAvatarCalendarPicker";

const EYES: MeyGatewayElement[] = [
  "wheel",
  "cross",
  "sky",
  "fire",
  "air",
  "earth",
  "water",
  "sun",
  "lightning",
  "abyss",
  "shadow",
  "tree",
];

describe("MeyAvatar pickers", () => {
  it("registers the sun overrides", () => {
    const components = getElementTheme("sun").components;
    expect(components?.MeyEyePicker).toBe(MeyAvatarEyePicker);
    expect(components?.MeyDatePicker).toBe(MeyAvatarDatePicker);
    expect(components?.MeyCalendarPicker).toBe(MeyAvatarCalendarPicker);
  });

  it("voices the eye picker in sun comic chrome", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyAvatarEyePicker element="sun" eyes={EYES} value={["sun"]} label="Marks" />,
      </MeyProvider>,
    );
    expect(html).toContain("data-mey-eye-picker");
    expect(html).toContain('data-element="sun"');
    expect(html).toContain('data-selected="true"');
    expect(html.match(/<svg/g)?.length).toBe(EYES.length);
  });

  it("renders the sun calendar panel", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyAvatarCalendarPicker element="sun" value="2026-11-23" label="Date" />,
      </MeyProvider>,
    );
    expect(html).toContain("data-mey-calendar");
    expect(html).toContain('data-element="sun"');
    expect(html).toContain("November 2026");
  });

  it("renders the sun date field", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyAvatarDatePicker element="sun" value="2026-11-23" label="Date" />,
      </MeyProvider>,
    );
    expect(html).toContain("data-mey-datepicker");
    expect(html).toContain('data-element="sun"');
  });
});
