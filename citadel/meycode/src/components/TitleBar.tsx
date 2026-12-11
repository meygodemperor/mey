"use client";

import { MeyButton } from "@meymatrix/ui";
import {
  IconChevronLeft,
  IconChevronRight,
  IconGear,
  IconLayout,
  IconSearch,
} from "./icons";

interface TitleBarProps {
  sidebarVisible: boolean;
  panelVisible: boolean;
  onToggleSidebar: () => void;
  onTogglePanel: () => void;
  onOpenPalette: () => void;
  onOpenSettings: () => void;
}

const layoutBtn =
  "inline-grid size-[26px] place-items-center rounded-[4px] text-[#cccccc] hover:bg-white/10 aria-pressed:bg-white/10";

/**
 * TitleBar — the editor's top chrome: layout controls + navigation on
 * the left, the centered command-center pill, layout toggles on the
 * right. App-local composition (MeyButton ghosts + layout glyphs);
 * the pill opens the command palette.
 */
export function TitleBar({
  sidebarVisible,
  panelVisible,
  onToggleSidebar,
  onTogglePanel,
  onOpenPalette,
  onOpenSettings,
}: TitleBarProps) {
  return (
    <header
      data-meycode-titlebar
      className="flex h-[35px] flex-none items-center gap-1 border-b border-[#2b2b2b] bg-[#181818] px-2 text-[#cccccc] select-none"
    >
      <div className="flex items-center gap-0.5">
        <MeyButton
          variant="ghost"
          size="sm"
          aria-label="Go Back"
          title="Go Back (Alt+Left)"
          className="!px-1 opacity-40"
        >
          <IconChevronLeft />
        </MeyButton>
        <MeyButton
          variant="ghost"
          size="sm"
          aria-label="Go Forward"
          title="Go Forward (Alt+Right)"
          className="!px-1 opacity-40"
        >
          <IconChevronRight />
        </MeyButton>
      </div>

      <div className="flex flex-1 justify-center px-4">
        <button
          type="button"
          onClick={onOpenPalette}
          title="Search or run a command (Ctrl+Shift+P)"
          className="flex h-[26px] w-full max-w-[560px] items-center gap-2 rounded-[4px] border border-[#3c3c3c] bg-[#252526] px-2 text-left text-[12px] text-[#8b8b8b] hover:border-[#4a4d52]"
        >
          <IconSearch size={14} />
          <span className="truncate">Search or run a command</span>
        </button>
      </div>

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          className={layoutBtn}
          aria-pressed={sidebarVisible}
          aria-label="Toggle Primary Side Bar"
          title="Toggle Primary Side Bar (Ctrl+B)"
          onClick={onToggleSidebar}
        >
          <IconLayout region="left" />
        </button>
        <button
          type="button"
          className={layoutBtn}
          aria-pressed={panelVisible}
          aria-label="Toggle Panel"
          title="Toggle Panel (Ctrl+J)"
          onClick={onTogglePanel}
        >
          <IconLayout region="bottom" />
        </button>
        <button
          type="button"
          className={layoutBtn}
          aria-pressed={false}
          aria-label="Toggle Secondary Side Bar"
          title="Toggle Secondary Side Bar"
        >
          <IconLayout region="right" />
        </button>
        <button
          type="button"
          className={layoutBtn}
          aria-label="Customize Layout"
          title="Customize Layout…"
          onClick={onOpenSettings}
        >
          <IconGear size={16} />
        </button>
      </div>
    </header>
  );
}
