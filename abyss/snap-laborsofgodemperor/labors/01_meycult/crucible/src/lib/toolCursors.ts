import type { Tool } from "@/stores/toolStore";

export const TOOL_CURSORS: Record<Tool, string> = {
  select: "default",
  rectangle: "crosshair",
  ellipse: "crosshair",
  line: "crosshair",
  text: "crosshair",
  image: "crosshair",
  hand: "grab",
  zoom: "zoom-in",
  eyedropper: "crosshair",
};

export function applyToolCursor(stageContainer: HTMLDivElement | null, tool: Tool) {
  if (!stageContainer) return;
  stageContainer.style.cursor = TOOL_CURSORS[tool] || "default";
}
