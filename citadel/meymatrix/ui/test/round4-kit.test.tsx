import { readFileSync } from "node:fs";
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

  it("halftone layer renders only when requested (round 17)", () => {
    const withHalftone = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyBackground layers={["halftone"]} />
      </MeyProvider>,
    );
    expect(withHalftone).toContain('data-mey-layer="halftone"');
    expect(withHalftone).toContain("mey-stage__layer--halftone");
    const plain = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyBackground />
      </MeyProvider>,
    );
    expect(plain).not.toContain("halftone");
  });

  it("sun stage renders the halftone layer only when requested, default stage unchanged (round 17)", async () => {
    const { MeyModeProvider } = await import("../src/brand/MeyMode");
    const renderSun = (layers?: Array<"halftone">) =>
      renderToStaticMarkup(
        <MeyProvider element="sun">
          <MeyModeProvider>
            <MeyBackground element="sun" {...(layers ? { layers } : {})} />
          </MeyModeProvider>
        </MeyProvider>,
      );
    expect(renderSun(["halftone"])).toContain('data-mey-layer="halftone"');
    expect(renderSun()).not.toContain('data-mey-layer="halftone"');
    expect(renderSun()).not.toContain("mey-stage__layer--halftone");
  });

  it("sun stage honours fxExclude (caption) and fallback filters layers", async () => {
    const { MeyModeProvider } = await import("../src/brand/MeyMode");
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyModeProvider>
          <MeyBackground element="sun" fxExclude={["caption"]} layers={["halftone"]} />
        </MeyModeProvider>
      </MeyProvider>,
    );
    expect(html).not.toContain("mey-avatar-caption");
    expect(html).toContain('data-mey-layer="halftone"');
    const fallback = renderToStaticMarkup(
      <MeyProvider element="water">
        <MeyBackground layers={["rays", "grid"]} fxExclude={["grid"]} />
      </MeyProvider>,
    );
    expect(fallback).toContain('data-mey-layer="rays"');
    expect(fallback).not.toContain('data-mey-layer="grid"');
  });

  it("halftone CSS is tokenised and OFF by default (opacity fallback 0, round 17)", () => {
    const css = readFileSync(new URL("../src/background/background.css", import.meta.url), "utf8");
    expect(css).toContain(".mey-stage__layer--halftone");
    expect(css).toContain("opacity: var(--mey-stage-halftone-opacity, 0);");
    expect(css).toContain("--mey-stage-halftone-dot");
    expect(css).toContain("--mey-stage-halftone-dot-size");
    expect(css).toContain("--mey-stage-halftone-gap");
    for (const n of [1, 2, 3, 4]) {
      expect(css).toContain(`--mey-stage-halftone-pool-${n}-x`);
      expect(css).toContain(`--mey-stage-halftone-pool-${n}-y`);
      expect(css).toContain(`--mey-stage-halftone-pool-${n}-size`);
      expect(css).toContain(`--mey-stage-halftone-drift-${n}-duration`);
      expect(css).toContain(`@keyframes mey-stage-halftone-drift-${n}`);
    }
    expect(css).toContain("mask-image: radial-gradient(circle var(--mey-stage-halftone-pool-1-size");
    // Pool sizes are responsive clamps capped at the old fixed sizes.
    expect(css).toContain("clamp(240px, 55vmin, 570px)");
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
    expect(html).not.toContain("mey-page-header--center");
    expect(html).not.toContain("mey-page-header__accent-line");
  });

  it("align=center + accentLine are additive hooks", () => {
    const html = renderToStaticMarkup(
      <MeyPageHeader title="Centered" align="center" accentLine={<span>rule</span>} />,
    );
    expect(html).toContain("mey-page-header--center");
    expect(html).toContain('data-align="center"');
    expect(html).toContain("mey-page-header__accent-line");
    expect(html).toContain("rule");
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

import { MeyIcon } from "../src/icons/MeyIcon";
import { MeyKbd, MeyKbdSequence } from "../src/controls/MeyKbd";
import { MeyStatusBarItem } from "../src/editor/MeyStatusBar";
import { MeyQuickInput } from "../src/editor/MeyQuickInput";
import { MeyTitleBar, MeyTitleBarNav } from "../src/editor/MeyTitleBar";
import { MeyBreadcrumb } from "../src/editor/MeyBreadcrumb";
import { MeyMinimap } from "../src/editor/MeyMinimap";
import { MeyTerminal } from "../src/editor/MeyTerminal";
import { MeyMenu } from "../src/editor/MeyMenu";
import { MeySettingRow } from "../src/editor/MeySettingRow";
import { MeyToasts } from "../src/feedback/MeyToasts";

describe("round7 editor primitives", () => {
  it("MeyIcon renders named glyph with data attr", () => {
    const html = renderToStaticMarkup(<MeyIcon name="sourceControl" size={24} />);
    expect(html).toContain('data-mey-icon="sourceControl"');
    expect(html).toContain('width="24"');
  });

  it("MeyKbdSequence renders one chip per key", () => {
    const html = renderToStaticMarkup(<MeyKbdSequence keys="Ctrl+Shift+P" />);
    expect((html.match(/<kbd/g) ?? []).length).toBe(3);
    expect(renderToStaticMarkup(<MeyKbd>Esc</MeyKbd>)).toContain("Esc");
  });

  it("MeyStatusBarItem renders span without onClick, button with", () => {
    expect(renderToStaticMarkup(<MeyStatusBarItem>Ln 1</MeyStatusBarItem>)).toContain("<span");
    expect(renderToStaticMarkup(<MeyStatusBarItem onClick={() => {}}>main</MeyStatusBarItem>)).toContain("<button");
  });

  it("MeyQuickInput lists items with hints and sections", () => {
    const html = renderToStaticMarkup(
      <MeyQuickInput
        items={[
          { id: "a", label: "App.tsx", hint: "src / App.tsx", section: "Files" },
          { id: "b", label: "File: Save", hint: "Ctrl+S", section: "Commands" },
        ]}
        onSelect={() => {}}
      />,
    );
    expect(html).toContain('data-mey-quickinput-item="a"');
    expect(html).toContain("Files");
    expect(html).toContain("Commands");
  });

  it("MeyTitleBar lays out lead/center/actions; nav pair renders", () => {
    const html = renderToStaticMarkup(
      <MeyTitleBar lead={<MeyTitleBarNav />} center="Search" actions={<span>gear</span>} />,
    );
    expect(html).toContain("mey-titlebar__lead");
    expect(html).toContain("mey-titlebar__center");
    expect(html).toContain("Go Back");
  });

  it("MeyBreadcrumb marks the last segment active", () => {
    const html = renderToStaticMarkup(
      <MeyBreadcrumb items={[{ id: "1", label: "src" }, { id: "2", label: "App.tsx" }]} />,
    );
    expect(html).toContain("data-active");
    expect(html).toContain("App.tsx");
  });

  it("MeyMinimap renders one bar per line + viewport", () => {
    const html = renderToStaticMarkup(
      <MeyMinimap content={"a\nb\nc"} viewport={{ start: 0, end: 0.5 }} />,
    );
    expect((html.match(/mey-minimap__bar/g) ?? []).length).toBe(3);
    expect(html).toContain("mey-minimap__viewport");
  });

  it("MeyTerminal renders initial lines", () => {
    const html = renderToStaticMarkup(<MeyTerminal initialLines={["hello"]} />);
    expect(html).toContain("hello");
    expect(html).toContain("data-mey-terminal");
  });

  it("MeyMenu renders items, separators, danger tone", () => {
    const html = renderToStaticMarkup(
      <MeyMenu
        items={[
          { id: "open", label: "Open" },
          { id: "sep", separator: true },
          { id: "del", label: "Delete", danger: true, hint: "Del" },
        ]}
        onSelect={() => {}}
      />,
    );
    expect(html).toContain('data-mey-menu-item="open"');
    expect(html).toContain("mey-menu__sep");
    expect(html).toContain("data-danger");
  });

  it("MeySettingRow renders label, description, control", () => {
    const html = renderToStaticMarkup(
      <MeySettingRow label="Editor: Minimap" description="Show it.">toggle</MeySettingRow>,
    );
    expect(html).toContain("Editor: Minimap");
    expect(html).toContain("Show it.");
    expect(html).toContain("toggle");
  });

  it("MeyToasts renders items with tone; empty renders nothing", () => {
    const html = renderToStaticMarkup(
      <MeyToasts items={[{ id: "1", title: "Saved", message: "Done.", tone: "success" }]} onDismiss={() => {}} />,
    );
    expect(html).toContain('data-tone="success"');
    expect(renderToStaticMarkup(<MeyToasts items={[]} onDismiss={() => {}} />)).toBe("");
  });

  it("MeyEditorTabs preview tabs render data-preview", () => {
    const html = renderToStaticMarkup(
      <MeyEditorTabs tabs={[{ id: "a", label: "draft.ts", preview: true }]} activeId="a" />,
    );
    expect(html).toContain("data-preview");
  });
});

import { MeyStatusDot } from "../src/feedback/MeyStatusDot";
import { MeyModeProvider } from "../src/brand/MeyMode";

describe("MeyStatusDot", () => {
  it("renders tone + label, bare dot without children", () => {
    const html = renderToStaticMarkup(<MeyStatusDot tone="success">Lit</MeyStatusDot>);
    expect(html).toContain('data-tone="success"');
    expect(html).toContain("Lit");
    expect(renderToStaticMarkup(<MeyStatusDot />)).toContain('data-tone="muted"');
  });
});

describe("MeyModeProvider hydration safety (round 8 regression)", () => {
  it("first render stays canonical even when localStorage holds another mode", () => {
    const g = globalThis as unknown as Record<string, unknown>;
    const prevWindow = g.window;
    const prevLS = g.localStorage;
    g.window = g;
    g.localStorage = {
      getItem: (k: string) => (k === "meymatrix-mode-v1" ? "light" : null),
      setItem: () => {},
      removeItem: () => {},
    };
    try {
      const html = renderToStaticMarkup(
        <MeyProvider element="water">
          <MeyModeProvider defaultMode="dark">
            <span>probe</span>
          </MeyModeProvider>
        </MeyProvider>,
      );
      // SSR/hydration render must match: canonical dark, stored light is
      // applied only after mount (effect), never in the initializer.
      expect(html).toContain('data-mode="dark"');
    } finally {
      g.window = prevWindow;
      g.localStorage = prevLS;
    }
  });
});

import { defineAppMap } from "../src/nav/MeyAppMap";

describe("defineAppMap", () => {
  const map = defineAppMap([
    { element: "sun", path: "/", label: "Watch" },
    { element: "fire", path: "/drills", label: "Drills" },
    { element: "water", path: "/crew", label: "Crew" },
  ]);

  it("derives hrefs and labels tables", () => {
    expect(map.hrefs.fire).toBe("/drills");
    expect(map.labels.sun).toBe("Watch");
    expect(map.pathForElement("water")).toBe("/crew");
    expect(map.pathForElement("air")).toBeNull();
  });

  it("resolves element by longest-prefix path match", () => {
    expect(map.elementForPath("/")).toBe("sun");
    expect(map.elementForPath("/drills")).toBe("fire");
    expect(map.elementForPath("/drills/week-2")).toBe("fire");
    expect(map.elementForPath("/drillsx")).toBeNull();
    expect(map.elementForPath("/nowhere")).toBeNull();
  });
});

import { MeyOgCard } from "../src/brand/og";

describe("MeyOgCard", () => {
  it("renders title, eyebrow and emblem svg at card size", () => {
    const html = renderToStaticMarkup(<MeyOgCard title="Fixture launch" eyebrow="MeyMatrix" element="sun" />);
    expect(html).toContain("Fixture launch");
    expect(html).toContain("MeyMatrix");
    expect(html).toContain("<svg");
    expect(html).toContain("width:100%");
  });
});

import { MeyAxialNav } from "../src/nav/MeyAxialNav";

describe("nav surface slots", () => {
  it("axial bar consumes --mey-nav-bg with element fallback + shadow var", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyAxialNav origin="sun" />
      </MeyProvider>,
    );
    expect(html).toContain("--mey-nav-bg");
    expect(html).toContain("--mey-nav-shadow");
  });
});
