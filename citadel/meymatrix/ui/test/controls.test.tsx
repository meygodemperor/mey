import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyInput } from "../src/controls/MeyInput";
import { MeyLabel } from "../src/controls/MeyLabel";
import { MeySelect } from "../src/controls/MeySelect";
import { MeySwitch } from "../src/controls/MeySwitch";
import { MeyTabs, MeyTabsContent, MeyTabsList, MeyTabsTrigger } from "../src/controls/MeyTabs";
import { MeyTag } from "../src/controls/MeyTag";
import { MeyProvider } from "../src/provider/MeyProvider";

describe("elemental controls", () => {
  it("throws without element or provider — never guesses", () => {
    expect(() => renderToStaticMarkup(<MeyInput placeholder="Ember" />)).toThrow();
    expect(() => renderToStaticMarkup(<MeyLabel>Ember</MeyLabel>)).toThrow();
    expect(() => renderToStaticMarkup(<MeySelect />)).toThrow();
    expect(() => renderToStaticMarkup(<MeySwitch />)).toThrow();
    expect(() => renderToStaticMarkup(<MeyTabs />)).toThrow();
    expect(() => renderToStaticMarkup(<MeyTag>Ember</MeyTag>)).toThrow();
  });

  it("resolves every control from MeyProvider when the element prop is omitted", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="air">
        <div>
          <MeyInput />
          <MeyLabel>Air label</MeyLabel>
          <MeySelect>
            <option>Air</option>
          </MeySelect>
          <MeySwitch />
          <MeyTabs defaultValue="one">
            <MeyTabsList>
              <MeyTabsTrigger value="one">One</MeyTabsTrigger>
            </MeyTabsList>
            <MeyTabsContent value="one">Panel</MeyTabsContent>
          </MeyTabs>
          <MeyTag>Air</MeyTag>
        </div>
      </MeyProvider>,
    );
    expect((html.match(/data-element="air"/g) ?? []).length).toBeGreaterThanOrEqual(6);
    expect(html).toContain("--color-accent:#22e06a");
  });

  it("self-scopes the input to its element", () => {
    const html = renderToStaticMarkup(<MeyInput element="shadow" placeholder="Ember" />);
    expect(html).toContain("data-mey-input");
    expect(html).toContain('data-element="shadow"');
    expect(html).toContain("--color-accent:#1456f7");
  });

  it("keeps inactive tab panels mounted and hidden", () => {
    const html = renderToStaticMarkup(
      <MeyTabs element="sun" defaultValue="one">
        <MeyTabsList>
          <MeyTabsTrigger value="one">One</MeyTabsTrigger>
          <MeyTabsTrigger value="two">Two</MeyTabsTrigger>
        </MeyTabsList>
        <MeyTabsContent value="one">First panel.</MeyTabsContent>
        <MeyTabsContent value="two">Second panel.</MeyTabsContent>
      </MeyTabs>,
    );
    expect(html).toContain('data-state="active"');
    expect(html).toContain("First panel.");
    expect(html).toContain("Second panel.");
    expect(html).toContain('data-state="inactive"');
    expect(html).toContain('hidden=""');
  });

  it("renders a disabled trigger natively disabled so roving focus can skip it", () => {
    const html = renderToStaticMarkup(
      <MeyTabs element="sun" defaultValue="one">
        <MeyTabsList>
          <MeyTabsTrigger value="one">One</MeyTabsTrigger>
          <MeyTabsTrigger value="two" disabled>
            Two
          </MeyTabsTrigger>
        </MeyTabsList>
        <MeyTabsContent value="one">First panel.</MeyTabsContent>
        <MeyTabsContent value="two">Second panel.</MeyTabsContent>
      </MeyTabs>,
    );
    // The roving-focus handler filters `!tab.disabled` out of the tab
    // list before Arrow/Home/End index math — the native attribute is
    // the contract it reads.
    expect(html).toMatch(/<button[^>]*disabled=""/);
    expect(html).toContain('id="');
  });

  it("reflects the checked switch state", () => {
    const html = renderToStaticMarkup(<MeySwitch element="water" checked label="Ripple" />);
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('data-state="checked"');
    expect(html).toContain("Ripple");
    expect(html).toMatch(/aria-labelledby="[^"]+-label"/);
  });

  it("tints tags with the element accent", () => {
    const html = renderToStaticMarkup(<MeyTag element="sun">Ember</MeyTag>);
    expect(html).toContain("mey-tag--default");
    expect(html).toContain("--color-accent:#ff4400");
    expect(renderToStaticMarkup(<MeyTag element="sun" variant="secondary">Ember</MeyTag>)).toContain("mey-tag--secondary");
    expect(renderToStaticMarkup(<MeyTag element="sun" variant="outline">Ember</MeyTag>)).toContain("mey-tag--outline");
  });
});
