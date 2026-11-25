import { useToolStore } from "@/stores/toolStore";
import { useViewportStore } from "@/stores/viewportStore";
import { useCardTemplateStore } from "@/stores/cardTemplateStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Grid3X3, Magnet, Undo2, Redo2, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import type Konva from "konva";

interface ToolOptionsBarProps {
  stageRef: React.RefObject<Konva.Stage | null>;
}

export function ToolOptionsBar({ stageRef }: ToolOptionsBarProps) {
  const snapEnabled = useToolStore((s) => s.snapEnabled);
  const toggleSnap = useToolStore((s) => s.toggleSnap);
  const gridVisible = useToolStore((s) => s.gridVisible);
  const toggleGrid = useToolStore((s) => s.toggleGrid);
  const gridSize = useToolStore((s) => s.gridSize);
  const setGridSize = useToolStore((s) => s.setGridSize);

  const viewport = useViewportStore();
  const canUndo = true;
  const undo = () => { try { useCardTemplateStore.temporal.getState().undo(); } catch {} };
  const redo = () => { try { useCardTemplateStore.temporal.getState().redo(); } catch {} };

  return (
    <div className="flex h-9 items-center gap-1 border-b border-border bg-card px-3">
      <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={undo} disabled={!canUndo}>
        <Undo2 className="h-3 w-3" /> Undo
      </Button>
      <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={redo}>
        <Redo2 className="h-3 w-3" /> Redo
      </Button>

      <div className="mx-2 h-5 w-px bg-border" />

      <Button
        variant={snapEnabled ? "secondary" : "ghost"}
        size="sm"
        className="h-7 gap-1 text-xs"
        onClick={toggleSnap}
      >
        <Magnet className="h-3 w-3" /> Snap
      </Button>
      <Button
        variant={gridVisible ? "secondary" : "ghost"}
        size="sm"
        className="h-7 gap-1 text-xs"
        onClick={toggleGrid}
      >
        <Grid3X3 className="h-3 w-3" /> Grid
      </Button>

      {gridVisible && (
        <select
          value={gridSize}
          onChange={(e) => setGridSize(Number(e.target.value))}
          className="mr-1 rounded border border-border bg-background px-1 py-0.5 text-xs text-foreground"
        >
          <option value={5}>5px</option>
          <option value={10}>10px</option>
          <option value={25}>25px</option>
          <option value={50}>50px</option>
        </select>
      )}

      <div className="mx-2 h-5 w-px bg-border" />

      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => {
        const s = useViewportStore.getState();
        s.reset(stageRef.current?.width() || 800, stageRef.current?.height() || 600);
      }}>
        <Maximize2 className="h-3 w-3" />
      </Button>

      <span className="min-w-[3rem] text-center text-xs tabular-nums text-muted-foreground">
        {Math.round(viewport.scale * 100)}%
      </span>
    </div>
  );
}
