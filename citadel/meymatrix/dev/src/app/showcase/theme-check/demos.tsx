"use client";

/**
 * Interactive fixtures for the theme-check page: the few components that
 * need state to render meaningfully (dialogs, pickers, lists, tabs…).
 * Everything else is rendered statically by the server page.
 */
import { useState } from "react";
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
      hrefs={{ sun: "#", fire: "#", air: "#", water: "#", earth: "#", sky: "#", abyss: "#" }}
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
