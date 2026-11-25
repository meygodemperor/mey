import { useViewportStore } from "@/stores/viewportStore";
import { useCardTemplateStore } from "@/stores/cardTemplateStore";
import { useToolStore } from "@/stores/toolStore";

export function StatusBar() {
  const viewport = useViewportStore();
  const activeTool = useToolStore((s) => s.activeTool);
  const template = useCardTemplateStore((s) => s.selectedTemplate);

  return (
    <div className="flex h-7 items-center justify-between border-t border-border bg-card px-4 text-xs text-muted-foreground">
      <div className="flex items-center gap-3">
        <span>{Math.round(viewport.scale * 100)}%</span>
        <span>Tool: {activeTool}</span>
        {template && (
          <span>
            Card: {template.metadata.card_width}×{template.metadata.card_height}px
          </span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span>{template ? `${template.layers.length} layers` : ""}</span>
      </div>
    </div>
  );
}
