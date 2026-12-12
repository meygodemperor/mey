import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyMandalaTabs, type MeyMandalaTab } from "../src/controls/MeyMandalaTabs";

const TABS: MeyMandalaTab[] = [
  { value: "journal", element: "water", label: "Journal" },
  { value: "mandala", element: "sky", label: "Mandala" },
];

describe("MeyMandalaTabs", () => {
  it("minimizes to the selected eye and name in a card", () => {
    const html = renderToStaticMarkup(<MeyMandalaTabs tabs={TABS} value="mandala" />);
    expect(html).toContain("data-mey-mandala-tabs");
    expect(html).toContain('data-state="closed"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("Mandala tabs: Mandala");
    // The card eye is the sky eye (its hand-authored accent fill).
    expect(html).toContain('fill="#44ffff"');
    expect(html).toContain(">Mandala</span>");
    expect(html).not.toContain('role="dialog"');
  });

  it("opens the sun axial with bottom tags only on tab eyes", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="journal" defaultOpen origin="sun" />,
    );
    // A page of its own within the same route — never a dialog overlay.
    expect(html).toContain('data-part="stage"');
    expect(html).toContain('role="region"');
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('aria-modal');
    // Tab eyes are buttons wearing their labels as bottom tags.
    expect(html).toMatch(/<button[^>]*data-axial-seat="water"[^>]*>/);
    expect(html).toMatch(/<button[^>]*data-axial-seat="sky"[^>]*>/);
    expect(html).toContain(">Journal</span>");
    expect(html).toContain(">Mandala</span>");
    // Seated non-tab eyes render bare — present, but never buttons.
    expect(html).toContain('data-axial-seat="sun"');
    expect(html).not.toMatch(/<button[^>]*data-axial-seat="sun"/);
    expect(html).not.toMatch(/<button[^>]*data-axial-seat="fire"/);
  });

  it("wears every tab tag in the one mandala format — sun solid", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="journal" defaultOpen origin="sun" />,
    );
    // Both tags self-scope to sun (the mandala detail format), never to
    // their own eye's element colours.
    expect((html.match(/data-element="sun"/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(html).not.toContain("mey-eye-tag--accent");
    expect(html).not.toContain("mey-mandala-tabs__close");
  });

  it("opens the way gateway with only tab seats interactive", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="mandala" defaultOpen origin="way" />,
    );
    expect(html).toMatch(/<button[^>]*data-gateway-seat="water"[^>]*>/);
    expect(html).toMatch(/<button[^>]*data-gateway-seat="sky"[^>]*>/);
    expect(html).toContain('data-gateway-seat="sun"');
    expect(html).not.toMatch(/<button[^>]*data-gateway-seat="sun"/);
  });

  it("drops tabs whose eye the origin does not seat", () => {
    // Water has no seat in the lightning axial — its tag and pick vanish.
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="mandala" defaultOpen origin="lightning" />,
    );
    expect(html).toMatch(/<button[^>]*data-axial-seat="sky"[^>]*>/);
    expect(html).not.toContain('data-axial-seat="water"');
    expect(html).not.toContain(">Journal</span>");
  });

  it("hides the card on the selector page (showCard false)", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="journal" defaultOpen showCard={false} />,
    );
    expect(html).toContain('data-part="stage"');
    expect(html).not.toContain("mey-mandala-tabs__card");
    expect(html).not.toContain("aria-expanded");
  });

  it("keeps both arrows visible but disabled with a single tab", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={[TABS[0]]} value="journal" />,
    );
    expect(html).toContain('aria-label="Previous tab"');
    expect(html).toContain('aria-label="Next tab"');
    expect((html.match(/disabled=""/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(html).toContain("opacity:0.45");
  });

  it("renders nothing without tabs", () => {
    const html = renderToStaticMarkup(<MeyMandalaTabs tabs={[]} />);
    expect(html).toBe("");
  });

  it("seat buttons carry tab labels, aria-selected and the roving stop", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="journal" defaultOpen origin="sun" />,
    );
    const seatTag = (element: string) =>
      html.match(new RegExp(`<button[^>]*data-axial-seat="${element}"[^>]*>`))?.[0] ?? "";
    const water = seatTag("water"); // selected tab (value=journal)
    const sky = seatTag("sky");
    expect(water).toContain('aria-label="Journal"');
    expect(water).toContain('role="tab"');
    expect(water).toContain('aria-selected="true"');
    expect(water).toContain('tabindex="0"');
    expect(sky).toContain('aria-label="Mandala"');
    expect(sky).toContain('aria-selected="false"');
    expect(sky).toContain('tabindex="-1"');
    // Tab words replace the generic seat names entirely.
    expect(html).not.toContain('aria-label="Mark water"');
    expect(html).not.toContain('aria-label="Mark sky"');
  });

  it("way gateway seats carry tab labels and the selected stop too", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="mandala" defaultOpen origin="way" />,
    );
    const sky = html.match(/<button[^>]*data-gateway-seat="sky"[^>]*>/)?.[0] ?? "";
    expect(sky).toContain('aria-label="Mandala"');
    expect(sky).toContain('aria-selected="true"');
    expect(sky).toContain('tabindex="0"');
  });

  it("links the card button to the stage by id while open", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="journal" defaultOpen origin="sun" />,
    );
    const controls = html.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controls).toBeTruthy();
    expect(controls).toContain("-stage");
    expect(html).toContain(`id="${controls}"`);
  });

  it("sets --eye-dead-below on the card eye for the generic title term", () => {
    // Water's dead-below fraction × 44px box = the 10.2px the deleted
    // per-element :has hack hardcoded; the var now carries it generically.
    const html = renderToStaticMarkup(<MeyMandalaTabs tabs={TABS} value="journal" />);
    expect(html).toMatch(/--eye-dead-below:0\.23/);
    const skyHtml = renderToStaticMarkup(<MeyMandalaTabs tabs={TABS} value="mandala" />);
    expect(skyHtml).toMatch(/--eye-dead-below:0\.25/);
  });

  it("omits aria-controls while closed (the stage is unmounted)", () => {
    const html = renderToStaticMarkup(<MeyMandalaTabs tabs={TABS} value="journal" />);
    expect(html).not.toContain("aria-controls");
    expect(html).not.toContain('data-part="stage"');
  });
});
