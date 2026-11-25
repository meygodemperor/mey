import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCardTemplateStore } from "@/stores/cardTemplateStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Save,
  FileDown,
  Layers,
  Trash2,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  GripVertical,
  Maximize2,
} from "lucide-react";
import { toYaml } from "@/lib/yaml";
import { cn } from "@/lib/utils";
import { interpolateText, type CardLayer, type CardTemplate, type TemplateVariable, type HoloStyle } from "@/lib/templateParser";
import { PokemonCard, type PokemonCardValues } from "@/components/cards/PokemonCard";
import { Toolbar } from "@/components/editor/Toolbar";
import { ToolOptionsBar } from "@/components/editor/ToolOptionsBar";
import { EditorCanvas } from "@/components/editor/EditorCanvas";
import { StatusBar } from "@/components/editor/StatusBar";
import { SaveIndicator } from "@/components/editor/SaveIndicator";
import { ShortcutOverlay } from "@/components/editor/ShortcutOverlay";
import { LayerContextMenu } from "@/components/editor/LayerContextMenu";
import { useToolStore } from "@/stores/toolStore";
import { useViewportStore } from "@/stores/viewportStore";
import { toast } from "sonner";

export default function CardEditor() {
  const { templateName } = useParams<{ templateName: string }>();
  const navigate = useNavigate();
  const templates = useCardTemplateStore((s) => s.templates);
  const selectedTemplate = useCardTemplateStore((s) => s.selectedTemplate);
  const selectTemplate = useCardTemplateStore((s) => s.selectTemplate);
  const updateTemplate = useCardTemplateStore((s) => s.updateTemplate);
  const updateLayer = useCardTemplateStore((s) => s.updateLayer);
  const addLayer = useCardTemplateStore((s) => s.addLayer);
  const removeLayer = useCardTemplateStore((s) => s.removeLayer);
  const yamlSource = useCardTemplateStore((s) => s.yamlSource);
  const setYamlSource = useCardTemplateStore((s) => s.setYamlSource);
  const applyYamlSource = useCardTemplateStore((s) => s.applyYamlSource);
  const exportYaml = useCardTemplateStore((s) => s.exportYaml);

  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [renamingLayerId, setRenamingLayerId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [previewValues, setPreviewValues] = useState<Record<string, string | number | undefined>>({});
  const [editingVars, setEditingVars] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);

  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const dirtyRef = useRef(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<any>(null);

  useEffect(() => {
    if (templateName) {
      const found = templates.find((t) => t.metadata.name === templateName);
      if (found) selectTemplate(found);
    }
  }, [templateName, templates, selectTemplate]);

  const isPokemon = useMemo(() => {
    if (!selectedTemplate) return false;
    return selectedTemplate.variables.some((v) =>
      ["pokemon_name", "hp", "card_type"].includes(v.name),
    );
  }, [selectedTemplate]);

  useEffect(() => {
    if (selectedTemplate) {
      const defaults: Record<string, string | number | undefined> = {};
      for (const v of selectedTemplate.variables) {
        defaults[v.name] = v.default ?? (v.type === "integer" ? 0 : "");
      }
      setPreviewValues(defaults);
    }
  }, [selectedTemplate]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
      if (e.key === "?" && e.shiftKey) {
        e.preventDefault();
        setShortcutOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const markDirty = useCallback(() => {
    if (!dirtyRef.current) {
      dirtyRef.current = true;
      setIsDirty(true);
    }
  }, []);

  const handleSave = useCallback(() => {
    if (!selectedTemplate) return;
    setIsSaving(true);
    try {
      selectTemplate(selectedTemplate);
      setLastSaved(new Date());
      setIsDirty(false);
      dirtyRef.current = false;
      toast.success("Template saved");
    } catch {
      toast.error("Failed to save");
    } finally {
      setIsSaving(false);
    }
  }, [selectedTemplate, selectTemplate]);

  const handleExport = useCallback(() => {
    if (!selectedTemplate) return;
    const yamlText = exportYaml(selectedTemplate);
    const blob = new Blob([yamlText], { type: "text/yaml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedTemplate.metadata.name.replace(/\s+/g, "_").toLowerCase()}.yaml`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("YAML exported");
  }, [selectedTemplate, exportYaml]);

  const handleSelect = useCallback(
    (id: string, e: unknown) => {
      const evt = e as { evt?: { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean } };
      const shift = evt?.evt?.shiftKey || evt?.evt?.metaKey || evt?.evt?.ctrlKey;
      setSelectedLayerIds((prev) => {
        if (shift) {
          return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
        }
        return [id];
      });
    },
    [],
  );

  const handleMultiSelect = useCallback((ids: string[]) => {
    setSelectedLayerIds(ids);
  }, []);

  const handleAddLayer = useCallback(
    (layerData: Record<string, unknown>) => {
      addLayer(layerData);
      markDirty();
      toast.success(`Added ${layerData.name}`);
    },
    [addLayer, markDirty],
  );

  const handleDeleteSelected = useCallback(() => {
    for (const id of selectedLayerIds) {
      removeLayer(id);
    }
    setSelectedLayerIds([]);
    markDirty();
    toast.success(`Deleted ${selectedLayerIds.length} layer(s)`);
  }, [selectedLayerIds, removeLayer, markDirty]);

  const insertVariable = useCallback(
    (varName: string) => {
      const layerId = selectedLayerIds[0];
      if (!layerId || !selectedTemplate) return;
      const layer = selectedTemplate.layers.find((l) => l.id === layerId);
      if (!layer || layer.type !== "text") return;
      const currentContent = layer.content || "";
      updateLayer(layerId, { content: currentContent + `{{${varName}}}` } as Record<string, unknown>);
      markDirty();
    },
    [selectedLayerIds, selectedTemplate, updateLayer, markDirty],
  );

  const handleRenameCommit = useCallback(() => {
    if (!renamingLayerId) return;
    updateLayer(renamingLayerId, { name: renameValue } as Record<string, unknown>);
    setRenamingLayerId(null);
    markDirty();
  }, [renamingLayerId, renameValue, updateLayer, markDirty]);

  if (!selectedTemplate) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-muted-foreground">Template not found</p>
      </div>
    );
  }

  const selectedLayer = selectedTemplate.layers.find((l) => l.id === selectedLayerIds[0]);
  const rootLayers = selectedTemplate.layers.filter((l) => !l.parent);

  function toggleGroupCollapse(groupId: string) {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  }

  function renderLayerRow(layer: CardLayer, depth = 0): React.ReactNode {
    const isSelected = selectedLayerIds.includes(layer.id);
    const isRenaming = renamingLayerId === layer.id;
    const children = selectedTemplate!.layers.filter((l) => l.parent === layer.id);

    return (
      <div key={layer.id}>
        <LayerContextMenu
          layerId={layer.id}
          layerName={layer.name}
          isLocked={layer.locked}
          isVisible={layer.visible}
          onRename={() => {
            setRenamingLayerId(layer.id);
            setRenameValue(layer.name);
          }}
        >
          <div
            className={cn(
              "flex items-center gap-1 border-b border-border/30 px-2 py-1 text-xs transition-colors",
              isSelected && "bg-crucible-accent/10",
              !layer.visible && "opacity-50",
            )}
            style={{ paddingLeft: 8 + depth * 16 }}
            onClick={() => setSelectedLayerIds([layer.id])}
          >
            {layer.type === "group" && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleGroupCollapse(layer.id);
                }}
                className="text-muted-foreground"
              >
                {collapsedGroups.has(layer.id) ? (
                  <ChevronRight className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            )}
            {layer.type !== "group" && <GripVertical className="h-3 w-3 text-muted-foreground/30" />}

            {isRenaming ? (
              <Input
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRenameCommit();
                  if (e.key === "Escape") setRenamingLayerId(null);
                }}
                onBlur={handleRenameCommit}
                className="h-5 flex-1 text-xs"
                autoFocus
              />
            ) : (
              <span
                className="flex-1 truncate"
                onDoubleClick={() => {
                  setRenamingLayerId(layer.id);
                  setRenameValue(layer.name);
                }}
              >
                {layer.name}
              </span>
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                updateLayer(layer.id, { visible: !layer.visible } as Record<string, unknown>);
                markDirty();
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              {layer.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                updateLayer(layer.id, { locked: !layer.locked } as Record<string, unknown>);
                markDirty();
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              <Lock className="h-3 w-3" />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                removeLayer(layer.id);
                setSelectedLayerIds((prev) => prev.filter((id) => id !== layer.id));
                markDirty();
                toast.success(`Deleted "${layer.name}"`);
              }}
              className="text-muted-foreground hover:text-crucible-no"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </LayerContextMenu>

        {layer.type === "group" && !collapsedGroups.has(layer.id) &&
          children.map((child) => renderLayerRow(child, depth + 1))}
      </div>
    );
  }

  return (
    <div className="-m-6 flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 items-center gap-2 border-b border-border bg-card px-3 py-1.5">
        <Button variant="ghost" size="sm" className="gap-2" onClick={() => navigate("/cards")}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Separator orientation="vertical" className="h-6" />
        <h2 className="font-heading text-sm">{selectedTemplate.metadata.name}</h2>
        <div className="ml-auto flex items-center gap-2">
          <SaveIndicator
            isDirty={isDirty}
            isSaving={isSaving}
            lastSaved={lastSaved}
            hasError={false}
            onSave={handleSave}
          />
          <Button variant="ghost" size="sm" className="gap-2" onClick={handleExport}>
            <FileDown className="h-3 w-3" /> Export
          </Button>
          <Button size="sm" className="gap-2" onClick={handleSave}>
            <Save className="h-3 w-3" /> Save
          </Button>
        </div>
      </div>

      {/* Tool Options Bar */}
      <ToolOptionsBar stageRef={stageRef} />

      {/* Main Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Toolbar */}
        <Toolbar />

        {/* Layer Panel */}
        <div className="w-56 shrink-0 border-r border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <span className="flex items-center gap-2 text-xs font-heading uppercase tracking-wider text-muted-foreground">
              <Layers className="h-3 w-3" /> Layers
            </span>
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="sm"
                className="h-5 px-1 text-xs"
                onClick={() => {
                  setSelectedLayerIds([]);
                  handleAddLayer({
                    type: "text",
                    name: "New Text",
                    content: "",
                    fontFamily: "Cabin",
                    fontSize: 24,
                    color: "#ffffff",
                    width: 200,
                    height: 40,
                  });
                }}
              >
                T
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-5 px-1 text-xs"
                onClick={() =>
                  handleAddLayer({
                    type: "shape",
                    name: "New Shape",
                    shapeType: "rectangle",
                    fillColor: "#333",
                    width: 150,
                    height: 80,
                  })
                }
              >
                □
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-5 px-1 text-xs"
                onClick={() =>
                  handleAddLayer({
                    type: "image",
                    name: "New Image",
                    width: 200,
                    height: 200,
                  })
                }
              >
                🖼
              </Button>
              {selectedLayerIds.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 px-1 text-xs text-crucible-no"
                  onClick={handleDeleteSelected}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
          <ScrollArea className="h-full">
            {selectedTemplate.layers.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <Layers className="h-6 w-6 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">No layers yet</p>
                <p className="text-[10px] text-muted-foreground">Use the toolbar or press T / R</p>
              </div>
            ) : (
              <div className="py-1">
                {rootLayers.map((layer) => renderLayerRow(layer))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Center Canvas + Card Preview */}
        <div className="relative flex flex-1 flex-col overflow-hidden" ref={canvasRef}>
          <div className="relative flex-1">
            <EditorCanvas
              layers={selectedTemplate.layers}
              selectedIds={selectedLayerIds}
              collapsedGroups={collapsedGroups}
              onSelect={handleSelect}
              onMultiSelect={handleMultiSelect}
              onAddLayer={handleAddLayer}
              width={canvasRef.current?.clientWidth || 800}
              height={canvasRef.current?.clientHeight || 600}
              stageRef={stageRef}
            />

            {isPokemon && (
              <div className="pointer-events-none absolute bottom-4 right-4 z-10 overflow-hidden rounded-lg shadow-2xl opacity-90 transition-opacity hover:opacity-100" style={{ width: 188, height: 263 }}>
                <PokemonCard
                  values={previewValues as PokemonCardValues}
                  holoStyle={(previewValues.holo_style as HoloStyle) || "None"}
                  scale={0.25}
                  interactive={false}
                  onImageUrlChange={(url) =>
                    setPreviewValues((pv) => ({ ...pv, card_art: url }))
                  }
                />
              </div>
            )}
          </div>
          <StatusBar />
        </div>

        {/* Right Panel */}
        <div className="w-72 shrink-0 border-l border-border bg-card">
          <Tabs defaultValue="properties" className="flex h-full flex-col">
            <TabsList className="shrink-0 rounded-none border-b border-border bg-transparent">
              <TabsTrigger value="properties" className="text-xs">Properties</TabsTrigger>
              <TabsTrigger value="variables" className="text-xs">Variables</TabsTrigger>
              <TabsTrigger value="yaml" className="text-xs">YAML</TabsTrigger>
            </TabsList>

            <TabsContent value="properties" className="flex-1 overflow-auto p-3">
              {selectedLayer ? (
                <LayerPropertiesEditor
                  layer={selectedLayer}
                  onUpdate={(changes) => {
                    updateLayer(selectedLayer.id, changes as Record<string, unknown>);
                    markDirty();
                  }}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 py-12 text-center">
                  <Maximize2 className="h-6 w-6 text-muted-foreground/20" />
                  <p className="text-xs text-muted-foreground">Select a layer on the canvas</p>
                  <p className="text-[10px] text-muted-foreground">or click its name in the Layers panel</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="variables" className="flex-1 overflow-auto p-3">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-heading uppercase tracking-wider text-muted-foreground">Variables</p>
                <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setEditingVars(!editingVars)}>
                  {editingVars ? "Test Values" : "Edit Vars"}
                </Button>
              </div>
              {editingVars ? (
                <VariableEditor
                  variables={selectedTemplate.variables}
                  onUpdate={(vars) => updateTemplate(selectedTemplate.metadata.name, { variables: vars } as any)}
                />
              ) : (
                <div className="space-y-3">
                  {selectedTemplate.variables.map((v) => (
                    <div key={v.name}>
                      <Label className="text-xs">
                        {v.label}
                        {v.required && <span className="text-crucible-no">*</span>}
                      </Label>
                      <VariableField v={v} values={previewValues} onChange={(val) => setPreviewValues((pv) => ({ ...pv, [v.name]: val }))} />
                      <p className="text-[10px] text-muted-foreground">
                        <code
                          className="cursor-pointer text-crucible-accent transition-colors hover:text-crucible-accent-2 hover:underline"
                          onClick={() => insertVariable(v.name)}
                        >
                          {`{{${v.name}}}`}
                        </code>{" "}
                        ({v.type})
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="yaml" className="flex-1 overflow-auto p-3">
              <textarea
                value={yamlSource}
                onChange={(e) => setYamlSource(e.target.value)}
                className="h-[calc(100%-3rem)] w-full resize-none rounded border border-border bg-background p-2 font-mono text-xs text-foreground"
              />
              <Button size="sm" className="mt-2 w-full" onClick={() => {
                if (applyYamlSource()) { markDirty(); toast.success("YAML applied"); }
                else toast.error("Invalid YAML");
              }}>
                Apply YAML
              </Button>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <ShortcutOverlay open={shortcutOpen} onClose={() => setShortcutOpen(false)} />
    </div>
  );
}

function VariableField({
  v,
  values,
  onChange,
}: {
  v: TemplateVariable;
  values: Record<string, string | number | undefined>;
  onChange: (val: string | number) => void;
}) {
  const val = values[v.name] ?? "";

  if (v.type === "select" || v.type === "rarity" || v.type === "card-stage" || v.type === "holo-style") {
    const opts = v.options || [];
    return (
      <select
        value={String(val)}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded border border-border bg-background px-2 py-1 text-xs text-foreground"
      >
        {opts.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    );
  }

  if (v.type === "integer") {
    return (
      <Input
        type="number"
        value={val}
        onChange={(e) => onChange(parseInt(e.target.value) || 0)}
        className="mt-1 text-xs"
      />
    );
  }

  if (v.type === "text" || v.type === "flavor-text") {
    return (
      <textarea
        value={String(val)}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-20 w-full rounded border border-border bg-background p-2 text-xs text-foreground"
      />
    );
  }

  return (
    <Input
      value={String(val)}
      onChange={(e) => onChange(e.target.value)}
      className="mt-1 text-xs"
    />
  );
}

function LayerPropertiesEditor({
  layer,
  onUpdate,
}: {
  layer: CardLayer;
  onUpdate: (changes: Record<string, unknown>) => void;
}) {
  const update = (k: string, v: unknown) => onUpdate({ [k]: v });

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div><Label className="text-[10px]">X</Label>
          <Input type="number" value={layer.x} onChange={(e) => update("x", Number(e.target.value))} className="mt-0.5 h-7 text-[10px]" />
        </div>
        <div><Label className="text-[10px]">Y</Label>
          <Input type="number" value={layer.y} onChange={(e) => update("y", Number(e.target.value))} className="mt-0.5 h-7 text-[10px]" />
        </div>
        <div><Label className="text-[10px]">Width</Label>
          <Input type="number" value={layer.width} onChange={(e) => update("width", Number(e.target.value))} className="mt-0.5 h-7 text-[10px]" />
        </div>
        <div><Label className="text-[10px]">Height</Label>
          <Input type="number" value={layer.height} onChange={(e) => update("height", Number(e.target.value))} className="mt-0.5 h-7 text-[10px]" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><Label className="text-[10px]">Z-Index</Label>
          <Input type="number" value={layer.zIndex} onChange={(e) => update("zIndex", Number(e.target.value))} className="mt-0.5 h-7 text-[10px]" />
        </div>
        <div><Label className="text-[10px]">Opacity</Label>
          <Input type="number" min={0} max={1} step={0.1} value={layer.opacity} onChange={(e) => update("opacity", Number(e.target.value))} className="mt-0.5 h-7 text-[10px]" />
        </div>
      </div>

      {layer.type === "text" && (
        <>
          <Separator />
          <div>
            <Label className="text-[10px]">Content</Label>
            <textarea value={layer.content || ""} onChange={(e) => update("content", e.target.value)}
              className="mt-0.5 h-24 w-full rounded border border-border bg-background p-2 font-mono text-xs text-foreground" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-[10px]">Font Size</Label>
              <Input type="number" value={layer.fontSize || 16} onChange={(e) => update("fontSize", Number(e.target.value))} className="mt-0.5 h-7 text-[10px]" />
            </div>
            <div><Label className="text-[10px]">Color</Label>
              <Input value={layer.color || "#ffffff"} onChange={(e) => update("color", e.target.value)} className="mt-0.5 h-7 text-[10px] font-mono" />
            </div>
          </div>
          <div>
            <Label className="text-[10px]">Text Align</Label>
            <div className="mt-0.5 flex gap-1">
              {(["left", "center", "right"] as const).map((a) => (
                <Button key={a} variant={layer.textAlign === a ? "secondary" : "outline"} size="sm"
                  className="h-7 flex-1 text-[10px]" onClick={() => update("textAlign", a)}>
                  {a === "left" ? "L" : a === "center" ? "C" : "R"}
                </Button>
              ))}
            </div>
          </div>
        </>
      )}

      {layer.type === "shape" && (
        <>
          <Separator />
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-[10px]">Fill Color</Label>
              <Input value={layer.fillColor || "#333"} onChange={(e) => update("fillColor", e.target.value)} className="mt-0.5 h-7 text-[10px] font-mono" />
            </div>
            <div><Label className="text-[10px]">Border Color</Label>
              <Input value={layer.borderColor || "#000"} onChange={(e) => update("borderColor", e.target.value)} className="mt-0.5 h-7 text-[10px] font-mono" />
            </div>
          </div>
          <div><Label className="text-[10px]">Border Width</Label>
            <Input type="number" value={layer.borderWidth || 0} onChange={(e) => update("borderWidth", Number(e.target.value))} className="mt-0.5 h-7 text-[10px]" />
          </div>
        </>
      )}

      {layer.type === "image" && (
        <>
          <Separator />
          <div><Label className="text-[10px]">Image URL</Label>
            <Input value={layer.content || layer.src || ""} onChange={(e) => update("content", e.target.value)} className="mt-0.5 text-[10px] font-mono" />
          </div>
        </>
      )}
    </div>
  );
}

function VariableEditor({
  variables,
  onUpdate,
}: {
  variables: TemplateVariable[];
  onUpdate: (vars: TemplateVariable[]) => void;
}) {
  return (
    <div className="space-y-2">
      {variables.map((v, i) => (
        <div key={i} className="rounded border border-border bg-muted/20 p-2">
          <div className="grid grid-cols-2 gap-1">
            <Input value={v.name} onChange={(e) => {
              const next = [...variables]; next[i] = { ...next[i], name: e.target.value }; onUpdate(next);
            }} className="h-6 text-[10px] font-mono" placeholder="name" />
            <Input value={v.label} onChange={(e) => {
              const next = [...variables]; next[i] = { ...next[i], label: e.target.value }; onUpdate(next);
            }} className="h-6 text-[10px]" placeholder="label" />
          </div>
          <select value={v.type} onChange={(e) => {
            const next = [...variables]; next[i] = { ...next[i], type: e.target.value as any }; onUpdate(next);
          }} className="mt-1 w-full rounded border border-border bg-background px-1 py-0.5 text-[10px]">
            <option value="string">String</option>
            <option value="text">Text</option>
            <option value="integer">Integer</option>
            <option value="select">Select</option>
          </select>
        </div>
      ))}
      <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => onUpdate([
        ...variables,
        { name: `custom_${variables.length + 1}`, label: `Custom ${variables.length + 1}`, type: "string" as const, required: false, default: "" },
      ])}>
        + Add Variable
      </Button>
    </div>
  );
}
