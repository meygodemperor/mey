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
