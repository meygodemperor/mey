import { create } from "zustand";
import { persist } from "zustand/middleware";
import { temporal } from "zundo";
import { toYaml, parseYaml } from "@/lib/yaml";
import { createDefaultTemplate, validateTemplate, type CardTemplate } from "@/lib/templateParser";
import { createPokemonTemplate } from "@/lib/pokemonTemplateFactory";

const BUILTIN_POKEMON_TEMPLATES = [
  () => createPokemonTemplate("Perfect Order — Aurorus", "Water"),
];

interface CardTemplateStore {
  templates: CardTemplate[];
  selectedTemplate: CardTemplate | null;
  yamlSource: string;
  yamlError: string | null;
  loading: boolean;

  loadTemplates: () => void;
  selectTemplate: (template: CardTemplate | null) => void;
  addTemplate: (template: CardTemplate) => void;
  updateTemplate: (name: string, template: Partial<CardTemplate>) => void;
  deleteTemplate: (name: string) => void;
  newTemplate: (name: string) => void;
  setYamlSource: (source: string) => void;
  applyYamlSource: () => boolean;
  exportYaml: (template: CardTemplate) => string;
  importYaml: (yamlText: string) => CardTemplate | null;
  duplicateTemplate: (template: CardTemplate) => void;
  updateLayer: (layerId: string, changes: Record<string, unknown>) => void;
  addLayer: (layer: Record<string, unknown>) => void;
  removeLayer: (layerId: string) => void;
  reorderLayer: (layerId: string, newZIndex: number) => void;
  setLoading: (loading: boolean) => void;
}

function generateId(): string {
  return `layer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const useCardTemplateStore = create<CardTemplateStore>()(
  temporal(
    persist(
      (set, get) => ({
        templates: [],
        selectedTemplate: null,
        yamlSource: "",
        yamlError: null,
        loading: false,

        loadTemplates: () => {
        const state = get();
        let { templates } = state;
        let changed = false;

        if (templates.length === 0) {
          templates = [createDefaultTemplate("Blank Card")];
          changed = true;
        }

        const hasPokemonVar = (t: CardTemplate) =>
          t.variables.some((v) => v.name === "pokemon_name");

        templates = templates.filter((t) => !hasPokemonVar(t));
        changed = true;

        for (const factory of BUILTIN_POKEMON_TEMPLATES) {
          templates.push(factory());
        }

        if (changed) {
          set({ templates });
        }
      },

      selectTemplate: (template) => {
        if (template) {
          set({
            selectedTemplate: template,
            yamlSource: toYaml(template),
            yamlError: null,
          });
        } else {
          set({ selectedTemplate: null, yamlSource: "", yamlError: null });
        }
      },

      addTemplate: (template) =>
        set((s) => ({ templates: [...s.templates, template] })),

      updateTemplate: (name, updates) =>
        set((s) => ({
          templates: s.templates.map((t) =>
            t.metadata.name === name ? { ...t, ...updates } : t,
          ),
          selectedTemplate:
            s.selectedTemplate?.metadata.name === name
              ? { ...s.selectedTemplate, ...updates }
              : s.selectedTemplate,
        })),

      deleteTemplate: (name) =>
        set((s) => ({
          templates: s.templates.filter((t) => t.metadata.name !== name),
          selectedTemplate:
            s.selectedTemplate?.metadata.name === name
              ? null
              : s.selectedTemplate,
        })),

      newTemplate: (name) => {
        const tmpl = createDefaultTemplate(name);
        set((s) => ({
          templates: [...s.templates, tmpl],
          selectedTemplate: tmpl,
          yamlSource: toYaml(tmpl),
          yamlError: null,
        }));
      },

      setYamlSource: (source) => set({ yamlSource: source, yamlError: null }),

      applyYamlSource: () => {
        const { yamlSource } = get();
        try {
          const parsed = parseYaml<CardTemplate>(yamlSource);
          const errors = validateTemplate(parsed);
          if (errors.length > 0) {
            set({ yamlError: errors.join("; ") });
            return false;
          }
          set((s) => ({
            selectedTemplate: parsed,
            templates: s.templates.map((t) =>
              t.metadata.name === parsed.metadata.name ? parsed : t,
            ),
            yamlError: null,
          }));
          return true;
        } catch (e) {
          set({ yamlError: (e as Error).message });
          return false;
        }
      },

      exportYaml: (template) => toYaml(template),

      importYaml: (yamlText) => {
        try {
          const parsed = parseYaml<CardTemplate>(yamlText);
          const errors = validateTemplate(parsed);
          if (errors.length > 0) return null;
          return parsed;
        } catch {
          return null;
        }
      },

      duplicateTemplate: (template) => {
        const copy = {
          ...template,
          metadata: {
            ...template.metadata,
            name: `${template.metadata.name} (Copy)`,
          },
          layers: template.layers.map((l) => ({
            ...l,
            id: generateId(),
          })),
        };
        set((s) => ({ templates: [...s.templates, copy] }));
      },

      updateLayer: (layerId, changes) =>
        set((s) => {
          if (!s.selectedTemplate) return s;
          const updatedLayers = s.selectedTemplate.layers.map((l) =>
            l.id === layerId ? { ...l, ...changes } : l,
          );
          const updated = { ...s.selectedTemplate, layers: updatedLayers };
          return {
            selectedTemplate: updated,
            templates: s.templates.map((t) =>
              t.metadata.name === updated.metadata.name ? updated : t,
            ),
            yamlSource: toYaml(updated),
          };
        }),

      addLayer: (layer) =>
        set((s) => {
          if (!s.selectedTemplate) return s;
          const newLayer = {
            id: generateId(),
            name: layer.name as string || "New Layer",
            type: layer.type as string || "text",
            parent: (layer.parent as string) || null,
            visible: true,
            locked: false,
            opacity: 1,
            x: 50,
            y: 50,
            width: 200,
            height: 60,
            rotation: 0,
            zIndex: s.selectedTemplate.layers.length + 1,
            ...layer,
          } as import("@/lib/templateParser").CardLayer;
          const updated = {
            ...s.selectedTemplate,
            layers: [...s.selectedTemplate.layers, newLayer],
          };
          return {
            selectedTemplate: updated,
            yamlSource: toYaml(updated),
          };
        }),

      removeLayer: (layerId) =>
        set((s) => {
          if (!s.selectedTemplate) return s;
          const updatedLayers = s.selectedTemplate.layers.filter(
            (l) => l.id !== layerId && l.parent !== layerId,
          );
          const updated = { ...s.selectedTemplate, layers: updatedLayers };
          return {
            selectedTemplate: updated,
            yamlSource: toYaml(updated),
          };
        }),

      reorderLayer: (layerId, newZIndex) =>
        set((s) => {
          if (!s.selectedTemplate) return s;
          const updatedLayers = s.selectedTemplate.layers.map((l) =>
            l.id === layerId ? { ...l, zIndex: newZIndex } : l,
          );
          const updated = { ...s.selectedTemplate, layers: updatedLayers };
          return {
            selectedTemplate: updated,
            yamlSource: toYaml(updated),
          };
        }),

      setLoading: (loading) => set({ loading }),
    }),
    {
      name: "crucible-card-templates",
      partialize: (state: CardTemplateStore) => ({
        templates: state.templates,
      }),
    },
  )
)
);

