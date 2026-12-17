import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * The MCP server is agent-facing tooling with zero coverage before this
 * suite — which is how `mey_validate` shipped an always-ok bug (the issue
 * collector recursed into itself instead of pushing). These tests spawn
 * the real stdio server and pin its contracts: validation must fail loudly,
 * drafts must fill every required token, theme resolution must handle
 * inverted packs (neutral) and snippets must match real prop shapes.
 */
const uiRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const serverPath = join(uiRoot, "scripts/mcp-server.mjs");

interface McpResult {
  ok?: boolean;
  issues?: string[];
  globalIssues?: string[];
  globalWarnings?: string[];
  generatedFrom?: string;
  error?: string;
  css?: string;
  usage?: string;
  themeUsage?: string;
  warnings?: string[];
  warningCount?: number;
  unsubstitutedCribVars?: string[];
  canonicalMode?: string;
  completeness?: Record<string, string[]>;
  voice?: Record<string, string>;
  fonts?: { loaded: string[]; missing: string[] };
  inspire?: { urls: string[]; images: string[] };
  candidates?: Record<string, { value: string }>;
  draftParams?: Record<string, string>;
  tools?: string[];
  icons?: string[];
  checklist?: string;
  neighborEmblem?: string;
  props?: Array<{ name: string; optional: boolean; type: string; description?: string }>;
  propsInterface?: string;
  propsInterfaceTruncated?: boolean;
  darkTokens?: unknown;
  lightTokens?: Record<string, string>;
  clean?: boolean;
  modes?: string[];
  contrast?: Record<string, Array<{ pair: string; ratio: number | null; pass: boolean | null }>>;
  parity?: {
    manifestModes: string[];
    builtinModes: string[] | null;
    registeredModes: string[] | null;
    navBackgroundLight: boolean | null;
    bagCoveredModes: string[];
  };
  unknownTokens?: string[];
}

let proc: ChildProcess;
let nextId = 0;
const pending = new Map<number, (value: McpResult) => void>();
let buffered = "";

function call(tool: string, args: Record<string, unknown>): Promise<McpResult> {
  const id = ++nextId;
  const promise = new Promise<McpResult>((resolve) => pending.set(id, resolve));
  proc.stdin?.write(JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name: tool, arguments: args } }) + "\n");
  return promise;
}

beforeAll(() => {
  proc = spawn(process.execPath, [serverPath], { cwd: uiRoot, stdio: ["pipe", "pipe", "ignore"] });
  proc.stdout?.on("data", (chunk: Buffer) => {
    buffered += chunk.toString();
    let nl: number;
    while ((nl = buffered.indexOf("\n")) >= 0) {
      const line = buffered.slice(0, nl).trim();
      buffered = buffered.slice(nl + 1);
      if (!line) continue;
      const msg = JSON.parse(line) as { id: number; result?: { content?: Array<{ text: string }> } };
      const resolve = pending.get(msg.id);
      if (resolve) {
        pending.delete(msg.id);
        resolve(JSON.parse(msg.result?.content?.[0]?.text ?? "{}"));
      }
    }
  });
});

afterAll(() => {
  proc.kill();
});

describe("mey_validate", () => {
  it("fails for a nonexistent file instead of reporting ok", async () => {
    const res = await call("mey_validate", { file: "meymatrix/ui/src/does-not-exist.tsx" });
    expect(res.ok).toBe(false);
    expect(res.issues?.join(" ")).toContain("file not found");
  });

  it("flags unknown --mey-* tokens in a file", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mey-mcp-"));
    const file = join(dir, "bad.css");
    writeFileSync(file, `.x { --mey-invented-token: 1; }\n`);
    const res = await call("mey_validate", { file });
    expect(res.ok).toBe(false);
    expect(res.issues?.join(" ")).toContain("--mey-invented-token");
  });

  it("whole-kit validation is green and stamped with its source", async () => {
    const res = await call("mey_validate", {});
    expect(res.ok).toBe(true);
    expect(res.issues).toEqual([]);
    expect(typeof res.generatedFrom).toBe("string");
  });

  it("file-scoped validation: a clean file passes on file issues alone", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mey-mcp-"));
    const good = join(dir, "good.tsx");
    writeFileSync(good, `export const Good = () => null;\n`);
    const res = await call("mey_validate", { file: good });
    expect(res.ok).toBe(true);
    expect(res.issues).toEqual([]);
    // Global findings (if any) never leak into the per-file verdict —
    // they ride in globalIssues/globalWarnings instead.
    expect(res.issues?.join(" ")).not.toContain("manifest entries");
    expect(res.warnings ?? []).not.toContain(expect.stringContaining("names font"));
  });

  it("file-scoped validation: failures list only this file's issues", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mey-mcp-"));
    const bad = join(dir, "bad.css");
    writeFileSync(bad, `.x { --mey-invented-token: 1; }\n`);
    const res = await call("mey_validate", { file: bad });
    expect(res.ok).toBe(false);
    expect(res.issues?.join(" ")).toContain("--mey-invented-token");
    expect(res.issues?.join(" ")).not.toContain("base theme");
    expect(res.issues?.join(" ")).not.toContain("manifest entries");
  });
});

describe("mey_theme_draft", () => {
  it("dark-only drafts fill every required token and accept the way identity", async () => {
    const res = await call("mey_theme_draft", { id: "nightx", identity: "way", modes: ["dark"], accent: "#ff0066", bg: "#123456" });
    expect(res.error).toBeUndefined();
    for (const token of ["--mey-accent:", "--mey-ring:", "--mey-radius-md:", "--mey-font-heading:", "--mey-font-body:", "--mey-bg:"]) {
      expect(res.css ?? "").toContain(token);
    }
    // Caller values must land on the token, not leak as invalid `bg:` lines
    // while the generic dark default survives (loop-test round 1 catch).
    expect(res.css ?? "").toContain("--mey-bg: #123456");
    expect(res.css ?? "").not.toContain("\n  bg:");
  });

  it("rejects unknown modes", async () => {
    const res = await call("mey_theme_draft", { id: "bogusmode", modes: ["sepia"] });
    expect(res.error).toContain("unknown mode");
  });
});

describe("mey_theme", () => {
  it("resolves the inverted neutral pack (dark canonical, light block)", async () => {
    const res = await call("mey_theme", { id: "neutral" });
    expect(res.darkTokens).not.toBeNull();
    expect(res.lightTokens?.["--mey-bg"]).toBe("#ffffff");
  });
});

describe("mey_usage", () => {
  it("emits the real MeyStepper step shape", async () => {
    const res = await call("mey_usage", { name: "MeyStepper" });
    expect(res.usage ?? "").toContain('value: "a"');
    expect(res.usage ?? "").toContain("icon:");
  });
});

describe("import voice (root preferred, subpath only when necessary)", () => {
  it("root-exported components snippet from the barrel", async () => {
    const res = await call("mey_usage", { name: "MeyButton" });
    expect(res.usage ?? "").toContain('from "@meymatrix/ui"');
  });

  it("subpath-only components snippet from their subpath, themed snippet stays valid", async () => {
    const res = await call("mey_usage", { name: "MeyPrintDeck" });
    expect(res.usage ?? "").toContain('from "@meymatrix/ui/print"');
    expect(res.themeUsage ?? "").toContain('MeyPrintDeck } from "@meymatrix/ui/print"');
    expect(res.themeUsage ?? "").toContain('MeyTheme } from "@meymatrix/ui"');
  });

  it("validator flags deep imports only for root-exported names", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mey-mcp-"));
    const bad = join(dir, "bad.tsx");
    writeFileSync(bad, `import { MeyButton } from "@meymatrix/ui/button";\n`);
    const good = join(dir, "good.tsx");
    writeFileSync(good, `import { MeyPrintDeck } from "@meymatrix/ui/print";\n`);
    const badRes = await call("mey_validate", { file: bad });
    expect(badRes.ok).toBe(false);
    expect(badRes.issues?.join(" ")).toContain("prefer the root");
    const goodRes = await call("mey_validate", { file: good });
    expect(goodRes.issues ?? []).toEqual([]);
  });
});

describe("mey_component props (extracted, never hand-written)", () => {
  it("MeyButton contract includes variants, sizes, and href", async () => {
    const res = await call("mey_component", { name: "MeyButton" });
    const names = (res.props ?? []).map((p) => p.name);
    expect(names).toContain("variant");
    expect(names).toContain("size");
    expect(names).toContain("href");
    expect(names).toContain("children");
  });

  it("MeyDialog required props are marked required with docs", async () => {
    const res = await call("mey_component", { name: "MeyDialog" });
    const open = (res.props ?? []).find((p) => p.name === "open");
    expect(open?.optional).toBe(false);
    expect(open?.description).toContain("Controlled visibility");
  });

  it("returns the full Props interface source, not a truncated excerpt (round 16)", async () => {
    const res = await call("mey_component", { name: "MeyButton" });
    expect(res.propsInterface ?? "").toContain("export interface MeyButtonProps");
    expect(res.propsInterface ?? "").toContain("variant");
    expect(res.propsInterface ?? "").toContain("size");
    // Full interface: ends at its closing brace, not mid-declaration.
    expect((res.propsInterface ?? "").trimEnd().endsWith("}")).toBe(true);
    expect(res.propsInterfaceTruncated).toBeUndefined();
  });

  it("MeyInlineWordmark (round 16) is in the component contract with its interface", async () => {
    const res = await call("mey_component", { name: "MeyInlineWordmark" });
    expect(res.error).toBeUndefined();
    const names = (res.props ?? []).map((p) => p.name);
    expect(names).toContain("text");
    expect(names).toContain("element");
    expect(res.propsInterface ?? "").toContain("export interface MeyInlineWordmarkProps");
  });
});

describe("mey_component props from .ts type files", () => {
  it("MeyMap contract is extracted from map/types.ts", async () => {
    const res = await call("mey_component", { name: "MeyMap" });
    const names = (res.props ?? []).map((p) => p.name);
    expect(names).toContain("points");
    expect(names).toContain("zones");
    expect(names).toContain("basemap");
  });
});

describe("theme draft modes + contrast", () => {
  it("dark-first modes put dark values in the canonical block", async () => {
    const res = await call("mey_theme_draft", { id: "darkfirst", modes: ["dark", "light"], bg: "#123456", text: "#f0f0f0" });
    const css = res.css ?? "";
    expect(css.split("\n")[1]).toContain("color-scheme: dark");
    expect(css).toContain("--mey-bg: #123456");
    expect(css).toContain('[data-mey-mode="light"]');
  });

  it("light-first modes put light values in the canonical block (round 14)", async () => {
    const res = await call("mey_theme_draft", { id: "lightfirst", modes: ["light", "dark"], bg: "#fafafa", text: "#111111" });
    const css = res.css ?? "";
    expect(res.canonicalMode).toBe("light");
    const canonIdx = css.indexOf('[data-mey-theme="lightfirst"] {');
    const canonBlock = css.slice(canonIdx, css.indexOf("\n}", canonIdx));
    expect(canonBlock).toContain("color-scheme: light");
    expect(canonBlock).toContain("--mey-bg: #fafafa");
    expect(css).toContain('[data-mey-mode="dark"]');
  });

  it("warns when a text/background pair fails WCAG AA", async () => {
    const res = await call("mey_theme_draft", { id: "lowcontrast", modes: ["light"], bg: "#ffffff", text: "#eeeeee" });
    expect((res.warnings ?? []).join(" ")).toContain("WCAG AA");
  });

  it("whole-kit validation warns about pack fonts the font package does not load", async () => {
    const res = await call("mey_validate", {});
    expect((res.warnings ?? []).join(" ")).toContain("Anton");
  });
});

describe("theme draft per-mode palettes", () => {
  it("light*/dark* params land in their own blocks", async () => {
    const res = await call("mey_theme_draft", {
      id: "permode",
      modes: ["dark", "light"],
      bg: "#111111",
      text: "#eeeeee",
      lightBg: "#fafafa",
      lightText: "#111111",
    });
    const css = res.css ?? "";
    expect(css).toContain("--mey-bg: #111111");
    expect(css).toContain("--mey-bg: #fafafa");
    expect(css).not.toContain("\n  bg:");
  });
});

describe("theme draft light-bg canonical assert (round 15)", () => {
  it("warns when lightBg lands nowhere: dark-only crib has no light block", async () => {
    const res = await call("mey_theme_draft", { id: "cribdarkonly", crib: "brutal", lightBg: "#f2ead9" });
    expect(res.canonicalMode).toBe("dark");
    expect((res.warnings ?? []).join(" ")).toContain("did not land in the light block");
    expect((res.warnings ?? []).join(" ")).toContain("#f2ead9");
  });

  it("warns when lightBg is passed to a single-mode (dark) draft", async () => {
    const res = await call("mey_theme_draft", { id: "darkdraftx", modes: ["dark"], lightBg: "#f2ead9", bg: "#101010" });
    expect((res.warnings ?? []).join(" ")).toContain("did not land in the light block");
  });

  it("does not warn when lightBg lands in the light block (geist crib)", async () => {
    const res = await call("mey_theme_draft", { id: "criblightok", crib: "geist", lightBg: "#fafafa" });
    expect((res.warnings ?? []).join(" ")).not.toContain("did not land in the light block");
  });
});

describe("theme draft crib-token leak warning", () => {
  it("lists vars that survived unsubstituted (lightBg against a dark-only crib)", async () => {
    const res = await call("mey_theme_draft", { id: "cribleak", crib: "brutal", lightBg: "#f2ead9" });
    expect(res.unsubstitutedCribVars ?? []).toContain("--mey-bg");
    expect((res.warnings ?? []).join(" ")).toContain("crib token(s) survived unsubstituted");
    expect((res.warnings ?? []).join(" ")).toContain("--mey-bg");
  });

  it("does not leak-warn when the substitutions land (geist accent)", async () => {
    const res = await call("mey_theme_draft", { id: "cribclean", crib: "geist", accent: "#ff8800" });
    expect(res.unsubstitutedCribVars ?? []).not.toContain("--mey-accent");
    expect((res.warnings ?? []).join(" ")).not.toContain("crib token(s) survived unsubstituted");
  });
});

describe("mey_pack_check", () => {
  it("scores geist complete with voiced button/card surfaces", async () => {
    const res = await call("mey_pack_check", { id: "geist" });
    expect(res.ok).toBe(true);
    expect(res.completeness?.dark).toEqual([]);
    expect(res.voice?.button).toBe("voiced");
    expect(res.voice?.card).toBe("voiced");
  });

  it("flags fonts a pack names but the font package does not load", async () => {
    const res = await call("mey_pack_check", { id: "paper" });
    expect((res.fonts?.missing ?? []).join(" ")).toContain("Bricolage Grotesque");
  });

  it("always reports warningCount matching the warnings list (round 14)", async () => {
    for (const id of ["geist", "study", "lantern"]) {
      const res = await call("mey_pack_check", { id });
      expect(res.warningCount).toBe(res.warnings?.length ?? 0);
    }
  });

  it("study/lantern voice labels via slot vars — no direct .mey-label warnings", async () => {
    for (const id of ["study", "lantern"]) {
      const res = await call("mey_pack_check", { id });
      expect((res.warnings ?? []).join(" ")).not.toContain(".mey-label");
    }
  });

  it("flare reaches warningCount 0 after label/control shadow slot migration (round 17)", async () => {
    const res = await call("mey_pack_check", { id: "flare" });
    expect(res.ok).toBe(true);
    expect(res.warningCount).toBe(0);
    expect(res.warnings ?? []).toEqual([]);
  });

  it("struggle reaches warningCount 0 after label/radius slot conversion (round 16)", async () => {
    const res = await call("mey_pack_check", { id: "struggle" });
    expect(res.ok).toBe(true);
    expect(res.warningCount).toBe(0);
    expect(res.warnings ?? []).toEqual([]);
  });

  it("furnace/terminal: scoped unlayered directs no longer warn; ok stays completeness+contrast (round 18)", async () => {
    for (const id of ["furnace", "terminal"]) {
      const res = await call("mey_pack_check", { id });
      expect((res.warnings ?? []).join(" ")).not.toContain(".mey-label");
      // Their control rules are `[data-mey-theme] .mey-input` — higher
      // specificity than the base class rule and unlayered, so they
      // WIN the cascade (round 18 warning model). ok semantics stay
      // completeness+contrast; `clean` is the warning-free channel.
      expect((res.warnings ?? []).join(" ")).not.toContain('direct "border-radius"');
      expect(res.ok).toBe(true);
    }
    const terminal = await call("mey_pack_check", { id: "terminal" });
    expect(terminal.warningCount).toBe(0);
    expect(terminal.clean).toBe(true);
    const furnace = await call("mey_pack_check", { id: "furnace" });
    expect(furnace.ok).toBe(true);
    expect(furnace.clean).toBe(false); // chat-voices-without-composer warning remains
  });

  it("flare is clean (ok + warningCount 0) after slot migration (round 18)", async () => {
    const res = await call("mey_pack_check", { id: "flare" });
    expect(res.ok).toBe(true);
    expect(res.warningCount).toBe(0);
    expect(res.clean).toBe(true);
    expect(res.voice?.tablet).toBe("voiced");
    expect(res.voice?.glyph).toBe("voiced");
    expect(res.voice?.terminal).toBe("voiced");
    expect(res.voice?.inspector).toBe("voiced");
    expect(res.voice?.calendar).toBe("voiced");
    expect(res.voice?.composer).toBe("voiced");
  });

  it("way parity: manifest = builtin = registered modes, light nav voiced", async () => {
    const res = await call("mey_pack_check", { id: "way" });
    expect(res.parity?.manifestModes).toEqual(["dark", "light"]);
    expect(res.parity?.builtinModes).toEqual(["dark", "light"]);
    expect(res.parity?.registeredModes).toEqual(["dark", "light"]);
    expect(res.parity?.navBackgroundLight).toBe(true);
    expect((res.warnings ?? []).join(" ")).not.toContain("parity:");
  });

  it("arcade parity: pack modes exceeding the fire element warn (bag-covered)", async () => {
    const res = await call("mey_pack_check", { id: "arcade" });
    expect(res.parity?.manifestModes).toEqual(["dark", "light"]);
    expect(res.parity?.builtinModes).toEqual(["dark"]);
    expect(res.parity?.bagCoveredModes).toEqual(["dark", "light"]);
    expect((res.warnings ?? []).join(" ")).toContain("differ from builtin fire modes");
  });

  it("geist parity: dual-mode delta without nav.backgroundLight warns", async () => {
    const res = await call("mey_pack_check", { id: "geist" });
    expect(res.parity?.navBackgroundLight).toBe(false);
    expect((res.warnings ?? []).join(" ")).toContain("backgroundLight");
  });

  it("flare declares no non-schema tokens (slot allowlist sanity)", async () => {
    const res = await call("mey_pack_check", { id: "flare" });
    expect(res.unknownTokens ?? []).toEqual([]);
    expect((res.warnings ?? []).join(" ")).not.toContain("non-schema token");
  });
});


describe("mey_theme_draft inspire", () => {
  it("carries inspiration refs into the CSS header and echoes them", async () => {
    const res = await call("mey_theme_draft", {
      id: "inspirex",
      modes: ["dark"],
      inspire: { urls: ["https://example.com/ref"], images: ["public/inspire/inspirex/shot.png"] },
    });
    expect(res.inspire?.urls).toEqual(["https://example.com/ref"]);
    expect(res.css ?? "").toContain("/* inspire: https://example.com/ref */");
    expect(res.css ?? "").toContain("/* inspire-ref: public/inspire/inspirex/shot.png */");
  });
});

describe("mey_pack_check editor surfaces", () => {
  it("reports editor-family voice coverage (geist leaves pane/source default)", async () => {
    const res = await call("mey_pack_check", { id: "geist" });
    expect(res.voice?.pane).toBe("default");
    expect(res.voice?.source).toBe("default");
  });

  it("lantern voices the editor surfaces it renders", async () => {
    const res = await call("mey_pack_check", { id: "lantern" });
    expect(res.ok).toBe(true);
    expect(res.voice?.button).toBe("voiced");
  });
});

describe("mey_context / mey_kit_map / crib draft", () => {
  it("kit_map lists tools incl itself and icon names", async () => {
    const res = await call("mey_kit_map", {});
    expect(res.tools ?? []).toContain("mey_context");
    expect(res.icons ?? []).toContain("search");
  });

  it("context element bundle carries checklist + neighbor emblem", async () => {
    const res = await call("mey_context", { task: "element" });
    expect(String(res.checklist ?? "")).toContain("ELEMENTS");
    expect(String(res.neighborEmblem ?? "")).toContain("SHAPE_D");
  });

  it("crib draft clones structure with substituted tokens", async () => {
    const res = await call("mey_theme_draft", { id: "cribx2", crib: "geist", accent: "#ff8800" });
    expect(res.css ?? "").toContain("crib: geist");
    expect(res.css ?? "").toContain("#ff8800");
  });

  it("crib draft voices light params into the light block and derives ring/element-accent from accent", async () => {
    const res = await call("mey_theme_draft", {
      id: "cribx13",
      crib: "geist",
      accent: "#ff8800",
      bg: "#101010",
      lightBg: "#fafafa",
      lightText: "#111111",
      lightAccent: "#2288ff",
    });
    const css = res.css ?? "";
    const lightIdx = css.indexOf('[data-mey-theme="cribx13"][data-mey-mode="light"]');
    expect(lightIdx).toBeGreaterThanOrEqual(0);
    const lightBlock = css.slice(lightIdx, css.indexOf("\n}", lightIdx));
    expect(lightBlock).toContain("--mey-bg: #fafafa");
    expect(lightBlock).toContain("--mey-text: #111111");
    expect(lightBlock).toContain("--mey-accent: #2288ff");
    expect(lightBlock).toContain("--mey-ring: #2288ff");
    expect(lightBlock).toContain("--mey-element-accent: #2288ff");
    expect(lightBlock).not.toContain("#101010");
    const canonIdx = css.indexOf('[data-mey-theme="cribx13"] {');
    const canonBlock = css.slice(canonIdx, css.indexOf("\n}", canonIdx));
    expect(canonBlock).toContain("--mey-bg: #101010");
    expect(canonBlock).toContain("--mey-accent: #ff8800");
    expect(canonBlock).toContain("--mey-ring: #ff8800");
    expect(canonBlock).toContain("--mey-element-accent: #ff8800");
    // Selectors and the pack's own header comment are renamed (the
    // provenance line keeps the crib name on purpose).
    expect(css).not.toContain('[data-mey-theme="geist"]');
    expect(css).not.toContain(".geist-");
    expect(css).not.toContain("/* geist");
    expect(css).toContain("crib: geist");
  });

  it("crib draft strips crib header + false-claim comments, keeps provenance only (round 17)", async () => {
    const res = await call("mey_theme_draft", { id: "cribhead17", crib: "pow", accent: "#00ff88" });
    const css = res.css ?? "";
    expect(res.error).toBeUndefined();
    // Provenance line survives; selectors are renamed.
    expect(css).toContain("/* crib: pow —");
    expect(css).toContain('[data-mey-theme="cribhead17"]');
    expect(css).toContain("#00ff88");
    // Crib header claims are gone: pow's palette description, its
    // warningCount claim (pow itself sits at warningCount 1), and
    // inspire refs renamed to a directory that does not exist.
    expect(css).not.toContain("deep deck red ground (#B01A24)");
    expect(css).not.toContain("warningCount stays 0");
    expect(css).not.toContain("inspire-ref: meymatrix/dev/public/inspire/cribhead17/");
    expect(css).not.toContain("/* pow");
  });

  it("crib draft honours requested modes[0] as canonical via block swap (round 18)", async () => {
    // geist is dark-canonical; requesting light-first must make the
    // PLAIN block light (its values + color-scheme), with the former
    // canonical values demoted to the dark mode block.
    const res = await call("mey_theme_draft", {
      id: "cribx14",
      crib: "geist",
      modes: ["light", "dark"],
      bg: "#fafafa",
      text: "#111111",
    });
    const css = res.css ?? "";
    expect(res.error).toBeUndefined();
    expect(res.canonicalMode).toBe("light");
    expect(res.modes).toEqual(["light", "dark"]);
    const canonIdx = css.indexOf('[data-mey-theme="cribx14"] {');
    const canonBlock = css.slice(canonIdx, css.indexOf("\n}", canonIdx));
    expect(canonBlock).toContain("color-scheme: light");
    expect(canonBlock).toContain("--mey-bg: #fafafa");
    expect(canonBlock).toContain("--mey-text: #111111");
    const darkIdx = css.indexOf('[data-mey-theme="cribx14"][data-mey-mode="dark"]');
    expect(darkIdx).toBeGreaterThanOrEqual(0);
    const darkBlock = css.slice(darkIdx, css.indexOf("\n}", darkIdx));
    expect(darkBlock).toContain("color-scheme: dark");
    expect(darkBlock).not.toContain("#fafafa");
  });

  it("crib draft hard-errors when the crib has no block for requested modes[0] (round 18)", async () => {
    const res = await call("mey_theme_draft", {
      id: "cribnope18",
      crib: "brutal",
      modes: ["light", "dark"],
    });
    expect(res.error).toContain("no light token block");
  });

  it("draft stamps fontLogo/fontHero/fontMono and returns the 10-pair contrast table (round 18)", async () => {
    const res = await call("mey_theme_draft", {
      id: "fontx18",
      modes: ["light", "dark"],
      fontLogo: '"Oswald", sans-serif',
      fontHero: '"Oswald", sans-serif',
      fontMono: '"JetBrains Mono", monospace',
    });
    expect(res.css ?? "").toContain('--mey-font-logo: "Oswald", sans-serif');
    expect(res.css ?? "").toContain('--mey-font-hero: "Oswald", sans-serif');
    expect(res.css ?? "").toContain('--mey-font-mono: "JetBrains Mono", monospace');
    expect(res.contrast?.light).toHaveLength(10);
    expect(res.contrast?.dark).toHaveLength(10);
    expect(res.contrast?.light?.[0]?.pair).toContain("--mey-text on --mey-bg");
    const crib = await call("mey_theme_draft", { id: "fontcrib18", crib: "geist", fontMono: '"JetBrains Mono", monospace' });
    expect(crib.css ?? "").toContain('--mey-font-mono: "JetBrains Mono", monospace');
    expect(Object.keys(crib.contrast ?? {}).length).toBeGreaterThan(0);
  });
});

describe("mey_theme_import", () => {
  it("extracts mapped token candidates from a fixture site", async () => {
    const { createServer } = await import("node:http");
    const html = `<html><head><meta name="theme-color" content="#101828"><link rel="stylesheet" href="/s.css"></head><body style="font-family:Inter,sans-serif">x</body></html>`;
    const css = `:root{--bg:#101828;--accent:#ff8800;--text:#e8eefc;--weird-thing:1px} body{font-family:"Space Grotesk",sans-serif}`;
    const srv = createServer((req, res) => {
      if (req.url === "/s.css") { res.setHeader("content-type", "text/css"); res.end(css); }
      else { res.setHeader("content-type", "text/html"); res.end(html); }
    });
    await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
    try {
      const port = (srv.address() as { port: number }).port;
      const res = await call("mey_theme_import", { url: `http://127.0.0.1:${port}/` });
      expect(res.candidates?.["--mey-accent"]?.value).toBe("#ff8800");
      expect(res.candidates?.["--mey-bg"]?.value).toBe("#101828");
      expect(res.draftParams?.accent).toBe("#ff8800");
    } finally {
      srv.close();
    }
  });
});
