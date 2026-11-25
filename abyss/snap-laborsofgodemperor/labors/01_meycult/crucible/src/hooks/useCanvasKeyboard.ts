import { useCallback, useEffect } from "react";
import type Konva from "konva";
import { useToolStore } from "@/stores/toolStore";
import { useViewportStore } from "@/stores/viewportStore";
import { useCardTemplateStore } from "@/stores/cardTemplateStore";

export function useCanvasKeyboard(
  stageRef: React.RefObject<Konva.Stage | null>,
  containerRef: React.RefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  const { setActiveTool } = useToolStore();
  const viewport = useViewportStore();

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return;
      const target = e.target as HTMLElement;
      const canvas = containerRef.current;
      if (!canvas || !canvas.contains(target)) return;

      const isMod = e.metaKey || e.ctrlKey;
      const isTyping =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if (e.key === "Escape") {
        e.preventDefault();
        setActiveTool("select");
        return;
      }

      if (isTyping) return;

      // Tool keys
      if (!isMod && !isTyping) {
        switch (e.key.toLowerCase()) {
          case "v": e.preventDefault(); setActiveTool("select"); return;
          case "r": e.preventDefault(); setActiveTool("rectangle"); return;
          case "o": e.preventDefault(); setActiveTool("ellipse"); return;
          case "l": e.preventDefault(); setActiveTool("line"); return;
          case "t": e.preventDefault(); setActiveTool("text"); return;
          case "h": e.preventDefault(); setActiveTool("hand"); return;
          case "z": e.preventDefault(); setActiveTool("zoom"); return;
          case "i": e.preventDefault(); setActiveTool("eyedropper"); return;
        }
      }

      // Mod shortcuts
      if (isMod) {
        switch (e.key) {
          case "z":
            e.preventDefault();
            if (e.shiftKey) {
              try { useCardTemplateStore.temporal.getState().redo(); } catch {}
            } else {
              try { useCardTemplateStore.temporal.getState().undo(); } catch {}
            }
            return;
          case "=":
          case "+":
            e.preventDefault();
            useViewportStore.setState((s) => ({ scale: Math.min(10, s.scale * 1.1) }));
            return;
          case "-":
            e.preventDefault();
            useViewportStore.setState((s) => ({ scale: Math.max(0.1, s.scale / 1.1) }));
            return;
          case "0":
            e.preventDefault();
            viewport.reset(stageRef.current?.width() || 800, stageRef.current?.height() || 600);
            return;
        }
      }
    },
    [enabled, viewport, setActiveTool, stageRef, containerRef],
  );

  useEffect(() => {
    if (!enabled) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, handleKeyDown]);
}
