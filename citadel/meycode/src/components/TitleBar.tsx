"use client";

import { MeyIcon, MeyTitleBar, MeyTitleBarButton, MeyTitleBarNav } from "@meymatrix/ui";

interface TitleBarProps {
  sidebarVisible: boolean;
  panelVisible: boolean;
  onToggleSidebar: () => void;
  onTogglePanel: () => void;
  onOpenPalette: () => void;
  onOpenSettings: () => void;
}

/**
 * TitleBar — editor top chrome composed from kit pieces: MeyTitleBar
 * frame, MeyTitleBarNav chevrons, the command-center pill, and layout
 * toggle buttons (MeyIcon layout glyphs, pressed = pane visible).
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
    <MeyTitleBar
      lead={<MeyTitleBarNav />}
      center={
        <button
          type="button"
          onClick={onOpenPalette}
          title="Search or run a command (Ctrl+Shift+P)"
          className="flex h-[26px] w-full max-w-[560px] items-center gap-2 rounded-[4px] border border-[#3c3c3c] bg-[#252526] px-2 text-left text-[12px] text-[#8b8b8b] hover:border-[#4a4d52]"
        >
          <MeyIcon name="search" size={14} />
          <span className="truncate">Search or run a command</span>
        </button>
      }
      actions={
        <>
          <MeyTitleBarButton
            label="Toggle Primary Side Bar"
            title="Toggle Primary Side Bar (Ctrl+B)"
            pressed={sidebarVisible}
            onClick={onToggleSidebar}
            icon={<MeyIcon name="layoutLeft" size={16} />}
          />
          <MeyTitleBarButton
            label="Toggle Panel"
            title="Toggle Panel (Ctrl+J)"
            pressed={panelVisible}
            onClick={onTogglePanel}
            icon={<MeyIcon name="layoutBottom" size={16} />}
          />
          <MeyTitleBarButton
            label="Toggle Secondary Side Bar"
            title="Toggle Secondary Side Bar"
            pressed={false}
            icon={<MeyIcon name="layoutRight" size={16} />}
          />
          <MeyTitleBarButton
            label="Customize Layout"
            title="Customize Layout…"
            onClick={onOpenSettings}
            icon={<MeyIcon name="gear" size={16} />}
          />
        </>
      }
    />
  );
}
