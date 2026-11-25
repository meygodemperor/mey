"use client";

import { useState } from "react";
import {
  MeyConsole,
  MeyEditorShell,
  MeyInspector,
  MeyOutline,
  MeyPane,
  MeySourceView,
  MeyWorkbench,
  type MeyInspectorField,
  type MeyOutlineItem,
} from "@meymatrix/ui";

/** Demo template tree — the card DSL's shape, statically rendered. */
const TEMPLATES: MeyOutlineItem[] = [
  {
    id: "aurorus",
    label: "Perfect Order — Aurorus",
    children: [
      { id: "aurorus-art", label: "Art layer" },
      { id: "aurorus-name", label: "Name plate" },
      { id: "aurorus-hp", label: "HP text" },
      { id: "aurorus-ability", label: "Ability text" },
    ],
  },
  {
    id: "blank",
    label: "Blank Card",
    children: [
      { id: "blank-frame", label: "Frame" },
      { id: "blank-title", label: "Title" },
    ],
  },
  { id: "holo", label: "Holo overlays" },
];

const SOURCE = `version: "1"
kind: CardTemplate
metadata:
  name: Perfect Order — Aurorus
  card_width: 63
  card_height: 88
  dpi: 300
variables:
  - name: hp
    label: Hit points
    type: integer
    required: true
  - name: ability
    label: Ability
    type: flavor-text
    required: false
layers:
  - id: art
    type: image
    name: Art layer
    x: 4
    y: 4
    width: 55
    height: 44
    fit: cover
  - id: name
    type: text
    name: Name plate
    content: "{{name}}"
    fontSize: 7
    fontWeight: bold`;

const FIELDS: MeyInspectorField[] = [
  { id: "name", label: "Name", type: "text", value: "Perfect Order — Aurorus", group: "Template" },
  { id: "width", label: "Width", type: "number", value: 63, group: "Template" },
  { id: "height", label: "Height", type: "number", value: 88, group: "Template" },
  { id: "dpi", label: "DPI", type: "number", value: 300, group: "Template" },
  { id: "hp", label: "HP", type: "expression", value: "{{hp}}", group: "Variables" },
  { id: "ability", label: "Ability", type: "expression", value: "{{ability}}", group: "Variables" },
  { id: "fit", label: "Fit", type: "select", value: "cover", options: ["fill", "contain", "cover", "tile"], group: "Art layer" },
  { id: "fontSize", label: "Font size", type: "number", value: 7, group: "Name plate" },
  { id: "color", label: "Color", type: "color", value: "#1a0b0b", group: "Name plate" },
];

const CONSOLE_ROWS = [
  { id: "c1", severity: "info" as const, message: "Template validated — 4 layers, 2 variables.", source: "aurorus" },
  { id: "c2", severity: "warn" as const, message: "Layer \"Holo overlays\" has no source image yet.", source: "holo" },
];

/**
 * The card editor — the shadow seat's engine page.
 *
 * Full app frame: the document is locked (see `MeyEditorShell`), and the
 * page fills the box under the fixed nav. Left rail = the template tree,
 * center = the YAML source, right = the inspector, bottom = validation.
 */
export default function CardsStage() {
  const [selected, setSelected] = useState<string | null>("aurorus-art");

  return (
    <MeyEditorShell element="lightning">
      <MeyWorkbench
        element="lightning"
        left={{
          title: "Templates",
          scroll: false,
          children: (
            <MeyOutline
              element="lightning"
              items={TEMPLATES}
              value={selected}
              onSelect={setSelected}
              defaultExpanded={["aurorus", "blank"]}
              label="Templates"
            />
          ),
        }}
        center={{
          title: "Source",
          children: <MeySourceView element="lightning" value={SOURCE} language="yaml" />,
        }}
        right={{
          title: "Inspector",
          children: <MeyInspector element="lightning" title="Layer" fields={FIELDS} />,
        }}
        bottom={{
          title: "Console",
          children: <MeyConsole element="lightning" rows={CONSOLE_ROWS} counts={{ info: 1, warn: 1, error: 0 }} />,
        }}
      />
    </MeyEditorShell>
  );
}
