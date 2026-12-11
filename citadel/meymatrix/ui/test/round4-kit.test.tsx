import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyBackground } from "../src/background/MeyBackground";
import { MeyCard } from "../src/components/MeyCard";
import { MeyDockNav } from "../src/nav/MeyDockNav";
import { MeyProvider } from "../src/provider/MeyProvider";

describe("MeyBackground layers", () => {
  it("renders requested layer divs and nothing extra by default", () => {
    const withLayers = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyBackground layers={["rays", "confetti", "aurora", "grain"]} />
      </MeyProvider>,
    );
    expect(withLayers).toContain('data-mey-layer="rays"');
    expect(withLayers).toContain('data-mey-layer="confetti"');
    expect(withLayers).toContain('data-mey-layer="aurora"');
    expect(withLayers).toContain('data-mey-layer="grain"');
    const plain = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyBackground />
      </MeyProvider>,
    );
    expect(plain).not.toContain("data-mey-layer");
  });
});

describe("MeyCard flow", () => {
  it("emits data-flow only when flow is set", () => {
    const flowing = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyCard flow>Hi</MeyCard>
      </MeyProvider>,
    );
    expect(flowing).toContain('data-flow="true"');
    const still = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyCard>Hi</MeyCard>
      </MeyProvider>,
    );
    expect(still).not.toContain("data-flow");
  });
});

describe("MeyDockNav", () => {
  it("renders links with aria-current on the active href", () => {
    const html = renderToStaticMarkup(
      <MeyDockNav
        activeHref="/lines"
        items={[
          { label: "Atlas", href: "/", element: "sun" },
          { label: "Lines", href: "/lines", element: "fire" },
        ]}
      />,
    );
    expect(html).toContain("data-mey-docknav");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/lines"');
  });
});

import { MeyTable } from "../src/components/MeyTable";

describe("MeyTable", () => {
  it("renders caption, headers, and aligned cells", () => {
    const html = renderToStaticMarkup(
      <MeyTable
        caption="Plans"
        columns={[
          { key: "feat", label: "Feature" },
          { key: "pro", label: "Pro", align: "center" },
        ]}
        rows={[{ feat: "Deployments", pro: "Included" }]}
      />,
    );
    expect(html).toContain("data-mey-table");
    expect(html).toContain("Plans");
    expect(html).toContain("Included");
    expect(html).toContain('data-align="center"');
  });
});

import { MeyConsole } from "../src/editor/MeyConsole";
import { MeySourceView } from "../src/editor/MeySourceView";

describe("MeyConsole derived counts", () => {
  it("derives strip counts from rows when counts are omitted", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyConsole
          rows={[
            { id: "1", severity: "error", message: "boom" },
            { id: "2", severity: "warn", message: "careful" },
            { id: "3", severity: "warn", message: "again" },
          ]}
        />
      </MeyProvider>,
    );
    expect(html).toContain("1 error");
    expect(html).toContain("2 warn");
    expect(html).toContain("0 info");
  });
});

describe("MeySourceView bash", () => {
  it("tokenizes comments and commands", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeySourceView value={"# deploy it\nnpm run build"} language="bash" />
      </MeyProvider>,
    );
    expect(html).toContain("tok-comment");
    expect(html).toContain("tok-key");
    expect(html).toContain('data-language="bash"');
  });
});

import { MeyPageHeader } from "../src/components/MeyPageHeader";

describe("MeyPageHeader", () => {
  it("renders kicker, title, description, and actions", () => {
    const html = renderToStaticMarkup(
      <MeyPageHeader kicker="Docs" title="Deploy in three moves" description={<p>Start here.</p>} actions={<span>CTA</span>} />,
    );
    expect(html).toContain("data-mey-page-header");
    expect(html).toContain("Deploy in three moves");
    expect(html).toContain("Start here.");
    expect(html).toContain("CTA");
  });
});

import { MeyActivityBar } from "../src/nav/MeyActivityBar";
import { MeyStatusBar } from "../src/editor/MeyStatusBar";
import { MeyEditorTabs } from "../src/editor/MeyEditorTabs";

describe("MeyActivityBar", () => {
  it("marks the active item and rides a badge", () => {
    const html = renderToStaticMarkup(
      <MeyActivityBar
        value="scm"
        items={[
          { id: "files", label: "Explorer", icon: <span>F</span> },
          { id: "scm", label: "Source Control", icon: <span>G</span>, badge: 3 },
        ]}
      />,
    );
    expect(html).toContain('data-mey-activitybar-item="scm"');
    expect(html).toContain("data-active");
    expect(html).toContain("mey-activitybar__badge");
    expect(html).toContain(">3<");
  });
});

describe("MeyStatusBar", () => {
  it("renders left and right groups", () => {
    const html = renderToStaticMarkup(
      <MeyStatusBar left={<span>main</span>} right={<span>Ln 1, Col 1</span>} />,
    );
    expect(html).toContain("data-mey-statusbar");
    expect(html).toContain("main");
    expect(html).toContain("Ln 1, Col 1");
  });
});

describe("MeyEditorTabs", () => {
  it("separates activate and close buttons (never nested)", () => {
    const html = renderToStaticMarkup(
      <MeyEditorTabs
        activeId="a"
        onClose={() => {}}
        tabs={[
          { id: "a", label: "App.tsx" },
          { id: "b", label: "api.ts", dirty: true },
        ]}
      />,
    );
    expect(html).toContain('data-mey-editortabs-main="a"');
    expect(html).toContain('data-mey-editortabs-close="b"');
    expect(html).toContain("data-dirty");
    expect((html.match(/<button/g) ?? []).length).toBe(4);
  });
});

import { MeyPane } from "../src/editor/MeyPane";

describe("MeyPane actions", () => {
  it("renders title-bar actions", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyPane title="Explorer" actions={<button type="button">…</button>}>
          body
        </MeyPane>
      </MeyProvider>,
    );
    expect(html).toContain("mey-pane__actions");
    expect(html).toContain("…");
  });
});

describe("MeyConsole label opt-out", () => {
  it("hides the strip when label is empty", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyConsole label="" rows={[{ id: "1", severity: "warn", message: "careful" }]} />
      </MeyProvider>,
    );
    expect(html).not.toContain("mey-console__strip");
    expect(html).toContain("careful");
  });
});
