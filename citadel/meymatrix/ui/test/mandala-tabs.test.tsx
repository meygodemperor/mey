import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import {
  MeyMandalaTabs,
  MeyMandalaTabsFlowSpacer,
  MeyMandalaTabChain,
  type MeyMandalaTab,
  type MeyMandalaTabsOpenReason,
} from "../src/controls/MeyMandalaTabs";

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

  it("fixed modifier adds the pinned-card class; absent by default", () => {
    const fixed = renderToStaticMarkup(<MeyMandalaTabs tabs={TABS} value="journal" fixed />);
    expect(fixed).toContain("mey-mandala-tabs--fixed");
    const plain = renderToStaticMarkup(<MeyMandalaTabs tabs={TABS} value="journal" />);
    expect(plain).not.toContain("mey-mandala-tabs--fixed");
  });

  it("accepts pick-reason open changes and onPick (typed callbacks)", () => {
    // Type-level contract (SSR never fires them): onOpenChange gains the
    // "pick"|"dismiss" reason so apps stop suppressing close-after-pick
    // with refs; one-arg callbacks stay assignable.
    const seen: Array<[boolean, MeyMandalaTabsOpenReason | undefined]> = [];
    const html = renderToStaticMarkup(
      <MeyMandalaTabs
        tabs={TABS}
        value="journal"
        onOpenChange={(open, reason) => seen.push([open, reason])}
        onPick={(tab) => seen.push([true, tab.value as MeyMandalaTabsOpenReason])}
      />,
    );
    expect(html).toContain("data-mey-mandala-tabs");
    const legacy = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="journal" onOpenChange={() => {}} />,
    );
    expect(legacy).toContain("data-mey-mandala-tabs");
  });

  it("renders the chain slot above the card when provided", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs
        tabs={TABS}
        value="journal"
        chain={
          <MeyMandalaTabChain
            eyes={[
              { element: "earth", label: "Evolve" },
              { element: "sun", label: "Skills", href: "/skills" },
            ]}
          />
        }
      />,
    );
    expect(html).toContain("mey-mandala-tabs--has-chain");
    expect(html).toContain('data-part="chain"');
    expect(html).toContain("data-mey-mandala-tab-chain");
    expect(html.indexOf("data-mey-mandala-tab-chain")).toBeLessThan(html.indexOf("mey-mandala-tabs__card"));
  });

  it("chain eyes render anchors, buttons or bare boxes by href/onEyePick", () => {
    const linked = renderToStaticMarkup(
      <MeyMandalaTabChain
        eyes={[
          { element: "earth", label: "Evolve", href: "/evolve" },
          { element: "sun", label: "Skills", href: "/skills" },
        ]}
      />,
    );
    expect(linked).toMatch(/<a[^>]*href="\/evolve"[^>]*aria-label="Evolve"/);
    expect(linked).toMatch(/<a[^>]*href="\/skills"[^>]*aria-label="Skills"/);
    // Pupil-centered fixed boxes — the same container as the card eye.
    expect((linked.match(/mey-eye__pupil-centered/g) ?? []).length).toBe(2);

    const pickable = renderToStaticMarkup(
      <MeyMandalaTabChain eyes={[{ element: "water", label: "Journal" }]} onEyePick={() => {}} />,
    );
    expect(pickable).toMatch(/<button[^>]*aria-label="Journal"/);

    const bare = renderToStaticMarkup(
      <MeyMandalaTabChain eyes={[{ element: "water", label: "Journal" }]} />,
    );
    expect(bare).not.toContain("<button");
    expect(bare).not.toContain("<a ");
    expect(bare).toContain('aria-hidden="true"');
  });

  // Flow-clearance contract: seat pages reserve the fixed card/stage
  // height in flow via the kit spacer (prop / standalone / CSS class),
  // never a hand-rolled app spacer.
  it("flowSpacer renders the card-clearance spacer before the tabs (closed)", () => {
    const html = renderToStaticMarkup(<MeyMandalaTabs tabs={TABS} value="mandala" flowSpacer />);
    expect(html).toContain("mey-mandala-tabs__flow-spacer");
    expect(html).not.toContain("mey-mandala-tabs__flow-spacer--stage");
    expect(html.indexOf("data-mey-mandala-tabs-flow-spacer")).toBeLessThan(html.indexOf('data-part="card"'));
  });

  it("flowSpacer renders the stage variant on the selector page (open, no card)", () => {
    const html = renderToStaticMarkup(
      <MeyMandalaTabs tabs={TABS} value="journal" open showCard={false} flowSpacer />,
    );
    expect(html).toContain("mey-mandala-tabs__flow-spacer--stage");
    expect(html).toContain('data-stage="true"');
  });

  it("no spacer by default (uncontrolled inline usage untouched)", () => {
    const html = renderToStaticMarkup(<MeyMandalaTabs tabs={TABS} value="mandala" />);
    expect(html).not.toContain("mey-mandala-tabs__flow-spacer");
  });

  it("MeyMandalaTabsFlowSpacer standalone renders card and stage variants", () => {
    const card = renderToStaticMarkup(<MeyMandalaTabsFlowSpacer />);
    expect(card).toContain("mey-mandala-tabs__flow-spacer");
    expect(card).not.toContain("--stage");
    expect(card).toContain('aria-hidden="true"');
    const stage = renderToStaticMarkup(<MeyMandalaTabsFlowSpacer stage />);
    expect(stage).toContain("mey-mandala-tabs__flow-spacer--stage");
  });

  it("stylesheet declares the flow-spacer tokens and responsive heights", () => {
    const css = readFileSync(new URL("../src/controls/mey-mandala-tabs.css", import.meta.url), "utf8");
    expect(css).toContain("--mey-mandala-tabs-flow-spacer:");
    expect(css).toContain("--mey-mandala-tabs-flow-spacer-sm:");
    expect(css).toContain("--mey-mandala-tabs-flow-spacer-stage:");
    // Desktop spacer = card height + axial top height (Paradise's
    // hand-rolled rule, now kit-owned); mobile = card height only.
    expect(css).toContain(".mey-mandala-tabs__flow-spacer:not(.mey-mandala-tabs__flow-spacer--stage)");
    expect(css).toContain("var(--mey-axial-nav-top-height, 8.5rem)");
  });
});
