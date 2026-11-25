import { useToolStore, type Tool } from "@/stores/toolStore";
import { cn } from "@/lib/utils";
import {
  MousePointer2,
  Square,
  Circle,
  Minus,
  Type,
  ImageIcon,
  Hand,
  ZoomIn,
  Pipette,
} from "lucide-react";

const TOOLS: { tool: Tool; icon: React.ElementType; label: string; shortcut: string }[] = [
  { tool: "select", icon: MousePointer2, label: "Select", shortcut: "V" },
  { tool: "rectangle", icon: Square, label: "Rectangle", shortcut: "R" },
  { tool: "ellipse", icon: Circle, label: "Ellipse", shortcut: "O" },
  { tool: "line", icon: Minus, label: "Line", shortcut: "L" },
  { tool: "text", icon: Type, label: "Text", shortcut: "T" },
  { tool: "image", icon: ImageIcon, label: "Image", shortcut: "I" },
  { tool: "hand", icon: Hand, label: "Hand", shortcut: "H" },
  { tool: "zoom", icon: ZoomIn, label: "Zoom", shortcut: "Z" },
  { tool: "eyedropper", icon: Pipette, label: "Eyedropper", shortcut: "I" },
];

export function Toolbar() {
  const activeTool = useToolStore((s) => s.activeTool);
  const setActiveTool = useToolStore((s) => s.setActiveTool);
  const fillColor = useToolStore((s) => s.fillColor);
  const strokeColor = useToolStore((s) => s.strokeColor);
  const setFillColor = useToolStore((s) => s.setFillColor);
  const setStrokeColor = useToolStore((s) => s.setStrokeColor);
  const swapColors = useToolStore((s) => s.swapColors);

  return (
    <div className="flex h-full w-12 shrink-0 flex-col items-center border-r border-border bg-card py-2">
      {TOOLS.map(({ tool, icon: Icon, label, shortcut }) => (
        <button
          key={tool}
          onClick={() => setActiveTool(tool)}
          className={cn(
            "group relative my-0.5 flex h-9 w-9 items-center justify-center rounded transition-colors",
            activeTool === tool
              ? "bg-crucible-accent text-crucible-bg shadow-sm shadow-crucible-accent/30"
              : "text-muted-foreground hover:bg-crucible-surface hover:text-foreground",
          )}
          title={`${label} (${shortcut})`}
        >
          <Icon className="h-4 w-4" />
        </button>
      ))}

      <div className="my-2 w-8 border-t border-border" />

      <button
        className="h-8 w-8 rounded border-2 border-border shadow-sm"
        style={{ backgroundColor: fillColor }}
        title="Fill Color"
        onClick={() => {
          const input = document.createElement("input");
          input.type = "color";
          input.value = fillColor;
          input.onchange = (e) => setFillColor((e.target as HTMLInputElement).value);
          input.click();
        }}
      />
      <button
        className="mt-1 h-8 w-8 rounded border-2 border-border shadow-sm"
        style={{ backgroundColor: strokeColor }}
        title="Stroke Color"
        onClick={() => {
          const input = document.createElement("input");
          input.type = "color";
          input.value = strokeColor;
          input.onchange = (e) => setStrokeColor((e.target as HTMLInputElement).value);
          input.click();
        }}
      />
      <button
        className="mt-1 flex h-6 w-6 items-center justify-center rounded text-xs text-muted-foreground hover:bg-crucible-surface"
        onClick={swapColors}
        title="Swap Colors (X)"
      >
        ⇄
      </button>
    </div>
  );
}
