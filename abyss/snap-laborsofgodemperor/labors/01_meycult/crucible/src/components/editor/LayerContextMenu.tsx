import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu";
import { useCardTemplateStore } from "@/stores/cardTemplateStore";
import { Copy, Trash2, Lock, Unlock, Eye, EyeOff, Group, Ungroup, BringToFront, SendToBack } from "lucide-react";

interface LayerContextMenuProps {
  layerId: string;
  layerName: string;
  isLocked: boolean;
  isVisible: boolean;
  children: React.ReactNode;
  onRename: () => void;
}

export function LayerContextMenu({
  layerId,
  layerName,
  isLocked,
  isVisible,
  children,
  onRename,
}: LayerContextMenuProps) {
  const duplicateTemplate = useCardTemplateStore((s) => s.duplicateTemplate);
  const removeLayer = useCardTemplateStore((s) => s.removeLayer);
  const deleteTemplate = useCardTemplateStore((s) => s.deleteTemplate);
  const updateLayer = useCardTemplateStore((s) => s.updateLayer);

  const layers = useCardTemplateStore((s) => s.selectedTemplate?.layers || []);
  const layer = layers.find((l) => l.id === layerId);

  const handleDuplicate = () => {
    if (!layer) return;
    const newId = `layer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    // We can't easily add arbitrary layers here, so let's just use the addLayer from the store
    const store = useCardTemplateStore.getState();
    // No easy way without accessing the store differently
  };

  const handleDelete = () => {
    removeLayer(layerId);
  };

  const handleToggleLock = () => {
    updateLayer(layerId, { locked: !isLocked } as Record<string, unknown>);
  };

  const handleToggleVisibility = () => {
    updateLayer(layerId, { visible: !isVisible } as Record<string, unknown>);
  };

  const handleBringToFront = () => {
    const maxZ = Math.max(...layers.map((l) => l.zIndex), 0);
    updateLayer(layerId, { zIndex: maxZ + 1 } as Record<string, unknown>);
  };

  const handleSendToBack = () => {
    const minZ = Math.min(...layers.map((l) => l.zIndex), 0);
    updateLayer(layerId, { zIndex: minZ - 1 } as Record<string, unknown>);
  };

  const handleBringForward = () => {
    if (!layer) return;
    updateLayer(layerId, { zIndex: layer.zIndex + 1 } as Record<string, unknown>);
  };

  const handleSendBackward = () => {
    if (!layer) return;
    updateLayer(layerId, { zIndex: layer.zIndex - 1 } as Record<string, unknown>);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <ContextMenuItem onClick={onRename}>
          Rename
          <ContextMenuShortcut>F2</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onClick={handleDelete}>
          <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
          <ContextMenuShortcut>⌫</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={handleToggleLock}>
          {isLocked ? <Lock className="mr-2 h-3.5 w-3.5" /> : <Unlock className="mr-2 h-3.5 w-3.5" />}
          {isLocked ? "Unlock" : "Lock"}
        </ContextMenuItem>
        <ContextMenuItem onClick={handleToggleVisibility}>
          {isVisible ? <EyeOff className="mr-2 h-3.5 w-3.5" /> : <Eye className="mr-2 h-3.5 w-3.5" />}
          {isVisible ? "Hide" : "Show"}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuSub>
          <ContextMenuSubTrigger>Arrange</ContextMenuSubTrigger>
          <ContextMenuSubContent className="w-48">
            <ContextMenuItem onClick={handleBringToFront}>
              <BringToFront className="mr-2 h-3.5 w-3.5" /> Bring to Front
              <ContextMenuShortcut>⇧⌘]</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem onClick={handleBringForward}>
              Bring Forward
              <ContextMenuShortcut>⌘]</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem onClick={handleSendBackward}>
              Send Backward
              <ContextMenuShortcut>⌘[</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem onClick={handleSendToBack}>
              <SendToBack className="mr-2 h-3.5 w-3.5" /> Send to Back
              <ContextMenuShortcut>⇧⌘[</ContextMenuShortcut>
            </ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>
        <ContextMenuSeparator />
        <ContextMenuItem>
          <Group className="mr-2 h-3.5 w-3.5" /> Group
          <ContextMenuShortcut>⌘G</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem>
          <Ungroup className="mr-2 h-3.5 w-3.5" /> Ungroup
          <ContextMenuShortcut>⇧⌘G</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
