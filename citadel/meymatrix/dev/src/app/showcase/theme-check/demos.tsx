"use client";

/**
 * Interactive fixtures for the theme-check page: the few components that
 * need state to render meaningfully (dialogs, pickers, lists, tabs…).
 * Everything else is rendered statically by the server page.
 */
import { useEffect, useState } from "react";
import {
  MeyAxialNav,
  MeyButton,
  MeyCalendarPicker,
  MeyDatePicker,
  MeyDialog,
  MeyEditableList,
  MeyEditorTabs,
  MeyIcon,
  MeyQuickInput,
  MeyStepper,
  MeyTerminal,
  MeyToasts,
  type MeyElement,
  type MeyToastItem,
  type MeyVerdictValue,
} from "@meymatrix/ui";
import { MeyVerdict } from "@meymatrix/ui/verdict";

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MeyButton onClick={() => setOpen(true)}>Open dialog</MeyButton>
      <MeyDialog open={open} onClose={() => setOpen(false)} label="Fixture dialog">
        <div className="flex flex-col gap-3 p-2">
          <p className="text-sm">Dialog surface fixture — overlay, border, shadow, type.</p>
          <div className="flex gap-2">
            <MeyButton onClick={() => setOpen(false)}>Confirm</MeyButton>
            <MeyButton variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </MeyButton>
          </div>
        </div>
      </MeyDialog>
    </>
  );
}

export function DateDemo() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-start gap-4">
      <MeyDatePicker label="Fixture date" value={value} onChange={setValue} />
      <MeyCalendarPicker label="Fixture calendar" value={value} onChange={setValue} />
    </div>
  );
}

export function EditableListDemo() {
  const [items, setItems] = useState<string[]>(["Alpha", "Beta"]);
  return <MeyEditableList items={items} onChange={setItems} addLabel="Add row" />;
}

export function StepperDemo() {
  const [value, setValue] = useState("two");
  return (
    <MeyStepper
      value={value}
      onValueChange={setValue}
      steps={[
        { value: "one", label: "Draft", icon: <MeyIcon name="files" size={16} /> },
        { value: "two", label: "Review", icon: <MeyIcon name="search" /> },
        { value: "three", label: "Ship", icon: <MeyIcon name="check" /> },
      ]}
    />
  );
}

export function VerdictDemo() {
  const [value, setValue] = useState<MeyVerdictValue>(null);
  return <MeyVerdict value={value} onChange={setValue} />;
}

export function ToastDemo() {
  const [items, setToasts] = useState<MeyToastItem[]>([]);
  const fire = (tone: MeyToastItem["tone"]) =>
    setToasts((prev) => [
      ...prev,
      { id: `${Date.now()}`, title: "Fixture toast", message: "This is how notifications voice in this pack.", tone },
    ]);
  return (
    <div className="flex flex-wrap gap-2">
      <MeyButton size="sm" onClick={() => fire("info")}>Info toast</MeyButton>
      <MeyButton size="sm" variant="secondary" onClick={() => fire("success")}>Success toast</MeyButton>
      <MeyButton size="sm" variant="secondary" onClick={() => fire("error")}>Error toast</MeyButton>
      <MeyToasts items={items} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} timeout={4000} />
    </div>
  );
}

export function EditorTabsDemo() {
  const [tabs, setTabs] = useState([
    { id: "a", label: "fixture.tsx" },
    { id: "b", label: "notes.ts", dirty: true },
    { id: "c", label: "draft.md", preview: true },
  ]);
  const [activeId, setActiveId] = useState("a");
  return (
    <MeyEditorTabs
      tabs={tabs}
      activeId={activeId}
      onSelect={setActiveId}
      onClose={(id) => {
        setTabs((prev) => prev.filter((t) => t.id !== id));
        if (activeId === id) setActiveId("a");
      }}
    />
  );
}

export function AxialDemo() {
  const [value, setValue] = useState<MeyElement | null>("sun");
  return (
    <MeyAxialNav
      origin="sun"
      value={value}
      onChange={setValue}
      hrefs={{ sun: "#demo-sun", fire: "#demo-fire", air: "#demo-air", water: "#demo-water", earth: "#demo-earth", sky: "#demo-sky", abyss: "#demo-abyss" }}
      labels={{ sun: "Watch", fire: "Drills", air: "Signals", water: "Crew", earth: "Stations", sky: "Council", abyss: "Campaigns" }}
    />
  );
}

export function QuickInputDemo() {
  return (
    <div className="max-w-[420px]">
      <MeyQuickInput
        items={[
          { id: "f1", label: "fixture.tsx", hint: "src / fixture.tsx", section: "Files", icon: <MeyIcon name="files" size={14} /> },
          { id: "f2", label: "notes.ts", hint: "src / notes.ts", section: "Files", icon: <MeyIcon name="files" size={14} /> },
          { id: "c1", label: "File: Save", hint: "Ctrl+S", section: "Commands", icon: <MeyIcon name="search" size={14} /> },
        ]}
        onSelect={() => {}}
      />
    </div>
  );
}

export function TerminalDemo() {
  return (
    <div className="h-[180px] rounded-md border">
      <MeyTerminal
        initialLines={["fixture shell — try `help`", ""]}
        onCommand={(cmd) => {
          const [head] = cmd.trim().split(/\s+/);
          if (head === "help") return ["commands: help, clear, echo <text>"];
          if (head === "clear") return ["__CLEAR__"];
          if (head === "echo") return [cmd.trim().slice(4)];
          return cmd.trim() ? [`fixture: unknown command ${head}`] : [];
        }}
      />
    </div>
  );
}

/**
 * InspirePanel — reference board for theme iteration: existing-site URLs
 * and PNG screenshots pinned beside the live fixtures. Server-listed
 * files come from public/inspire/<theme>/ (drop PNGs there — they show
 * up on reload); anything added here (URLs, uploads) is session-only.
 * Rendered OUTSIDE MeyTheme on purpose: references must show true colors.
 */
export function InspirePanel({
  theme,
  files,
  initialUrls,
}: {
  theme: string;
  files: string[];
  initialUrls: string[];
}) {
  const [urls, setUrls] = useState<string[]>(initialUrls);
  const [draft, setDraft] = useState("");
  const [uploads, setUploads] = useState<{ name: string; src: string }[]>([]);

  const domainOf = (u: string) => {
    try {
      return new URL(u).hostname;
    } catch {
      return u;
    }
  };

  const addFiles = (list: FileList | File[]) => {
    const next = Array.from(list)
      .filter((f) => f.type.startsWith("image/"))
      .map((f) => ({ name: f.name, src: URL.createObjectURL(f) }));
    if (next.length) setUploads((prev) => [...prev, ...next]);
  };

  return (
    <section
      aria-label={`Inspire references for ${theme}`}
      className="mb-8 rounded-xl border-2 border-dashed p-4"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        addFiles(e.dataTransfer.files);
      }}
    >
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-lg font-semibold">✦ Inspire — references for {theme}</h2>
        <p className="text-xs opacity-70">
          Drop PNG screenshots anywhere on this panel, or add site URLs. Files in{" "}
          <code>public/inspire/{theme}/</code> also appear here on reload. Keep this board in view
          while iterating voices below.
        </p>
      </div>

      <form
        className="mb-3 flex max-w-xl gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const u = draft.trim();
          if (u) setUrls((prev) => [...prev, u]);
          setDraft("");
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="https://existing-site-to-match.example"
          aria-label="Inspiration URL"
          className="min-w-0 flex-1 rounded-md border bg-transparent px-3 py-1.5 text-sm"
        />
        <button type="submit" className="rounded-md border px-3 py-1.5 text-sm">
          Add URL
        </button>
        <label className="cursor-pointer rounded-md border px-3 py-1.5 text-sm">
          Add PNG…
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            aria-label="Upload inspiration PNG"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </form>

      {files.length === 0 && uploads.length === 0 && urls.length === 0 && (
        <p className="text-sm opacity-70">
          No references yet — drop a screenshot of a site whose colors/type you want to steal, or
          paste its URL above.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {files.map((name) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={name}
            src={`/inspire/${theme}/${name}`}
            alt={`Inspiration reference ${name}`}
            className="h-40 w-full rounded-md border object-cover object-top"
          />
        ))}
        {uploads.map((u) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={u.src}
            src={u.src}
            alt={`Uploaded inspiration ${u.name}`}
            className="h-40 w-full rounded-md border object-cover object-top"
          />
        ))}
        {urls.map((u) => (
          <div key={u} className="flex items-center gap-2 rounded-md border px-3 py-2">
            <a href={u} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm underline-offset-2 hover:underline">
              <span className="font-medium">{domainOf(u)}</span>{" "}
              <span className="opacity-60">{u}</span>
            </a>
            <button
              type="button"
              aria-label={`Remove ${u}`}
              className="rounded px-1.5 text-xs opacity-60 hover:opacity-100"
              onClick={() => setUrls((prev) => prev.filter((x) => x !== u))}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * A11yOverlay — `?a11y=1` mode for the theme-check page: live computed-style
 * audit badges (contrast < 4.5 red, tap targets < 24px amber, interactive
 * elements without accessible names red) + focus-order numbering +
 * summary chip. Read-only; badges track scroll without layout shift.
 */
function luminance(r: number, g: number, b: number): number {
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function parseRgb(v: string): [number, number, number, number] | null {
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const parts = m[1].split(",").map((x) => parseFloat(x));
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
}

function effectiveBg(el: Element): [number, number, number] {
  let node: Element | null = el;
  while (node) {
    const bg = parseRgb(getComputedStyle(node).backgroundColor);
    if (bg && bg[3] > 0) return [bg[0], bg[1], bg[2]];
    node = node.parentElement;
  }
  return [255, 255, 255];
}

export function A11yOverlay() {
  const [summary, setSummary] = useState<{ contrast: number; targets: number; labels: number; focusable: number } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const root = document.querySelector("[data-theme-check]");
    if (!root) return;
    const layer = document.createElement("div");
    layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9999";
    document.body.appendChild(layer);
    const placed: { el: Element; badge: HTMLSpanElement }[] = [];
    const flagged: { el: Element; outline: string }[] = [];

    const badge = (el: Element, text: string, bg: string) => {
      const b = document.createElement("span");
      b.textContent = text;
      b.style.cssText = `position:absolute;font:600 10px/1.5 system-ui,sans-serif;padding:0 5px;border-radius:999px;color:#fff;background:${bg};white-space:nowrap`;
      layer.appendChild(b);
      placed.push({ el, badge: b });
    };
    const flag = (el: Element, outline: string) => {
      (el as HTMLElement).style.outline = outline;
      (el as HTMLElement).style.outlineOffset = "2px";
      flagged.push({ el, outline });
    };

    const scan = () => {
      let contrastFails = 0;
      let targetFails = 0;
      let labelFails = 0;
      // Contrast on direct-text elements.
      for (const el of Array.from(root.querySelectorAll("*"))) {
        const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
        if (!hasText) continue;
        const cs = getComputedStyle(el);
        const fg = parseRgb(cs.color);
        if (!fg) continue;
        const [br, bg2, bb] = effectiveBg(el);
        const l1 = luminance(fg[0], fg[1], fg[2]);
        const l2 = luminance(br, bg2, bb);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        if (ratio < 4.5) {
          contrastFails += 1;
          if (contrastFails <= 40) badge(el, `${ratio.toFixed(1)}:1`, "#c81e1e");
          flag(el, "2px solid #c81e1e");
        }
      }
      // Targets + names + focus order.
      const focusables = Array.from(
        root.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
      focusables.forEach((el, i) => {
        if (i < 60) badge(el, `#${i + 1}`, "#1d4ed8");
        const r = el.getBoundingClientRect();
        if ((r.width > 0 && r.width < 24) || (r.height > 0 && r.height < 24)) {
          targetFails += 1;
          flag(el, "2px solid #d97706");
        }
        const named = (el.getAttribute("aria-label") || el.textContent || "").trim().length > 0;
        if (!named) {
          labelFails += 1;
          flag(el, "2px solid #c81e1e");
        }
      });
      setSummary({ contrast: contrastFails, targets: targetFails, labels: labelFails, focusable: focusables.length });
    };
    scan();

    const reposition = () => {
      for (const { el, badge: b } of placed) {
        const r = el.getBoundingClientRect();
        b.style.left = `${r.left}px`;
        b.style.top = `${r.top - 18}px`;
      }
    };
    reposition();
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(reposition);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      for (const { el } of flagged) (el as HTMLElement).style.outline = "";
      layer.remove();
    };
  }, []);

  if (dismissed) return null;
  if (!summary) return null;
  return (
    <div className="fixed bottom-3 left-1/2 z-[10000] flex -translate-x-1/2 items-center gap-3 rounded-full border bg-black/85 px-4 py-1.5 text-xs text-white shadow-lg">
      <span>
        A11y: <b>{summary.contrast}</b> contrast · <b>{summary.targets}</b> targets · <b>{summary.labels}</b> unnamed ·{" "}
        <b>{summary.focusable}</b> focusable
      </span>
      <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss accessibility overlay" className="rounded-full px-1.5 opacity-80 hover:opacity-100">
        ✕
      </button>
    </div>
  );
}
