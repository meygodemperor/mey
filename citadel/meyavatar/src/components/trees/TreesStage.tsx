"use client";

import { useState } from "react";
import {
  MeyEditorShell,
  MeyGraphCanvas,
  MeyInspector,
  MeyTreeView,
  MeyWorkbench,
  type MeyGraphEdgeDef,
  type MeyGraphNodeDef,
  type MeyInspectorField,
  type MeyTreeViewItem,
} from "@meymatrix/ui";

/** The demo tree — a research tree, laid out by hand for v1. */
const NODES: MeyGraphNodeDef[] = [
  { id: "spark", x: 0, y: 180, label: "Spark", sub: "root", state: "unlocked", icon: "✦" },
  { id: "flame", x: -220, y: 60, label: "Flame", sub: "tier 1", state: "unlocked", icon: "🔥" },
  { id: "ember", x: 220, y: 60, label: "Ember", sub: "tier 1", state: "unlocked", icon: "✧" },
  { id: "inferno", x: -330, y: -80, label: "Inferno", sub: "tier 2", state: "available", icon: "☄" },
  { id: "emberfall", x: -110, y: -80, label: "Emberfall", sub: "tier 2", state: "available", icon: "◈" },
  { id: "cinder", x: 110, y: -80, label: "Cinder", sub: "tier 2", state: "locked", icon: "○" },
  { id: "sunfire", x: 330, y: -80, label: "Sunfire", sub: "tier 2", state: "locked", icon: "☀" },
  { id: "pyre", x: -330, y: -220, label: "Pyre", sub: "tier 3", state: "locked", icon: "△" },
  { id: "solace", x: -110, y: -220, label: "Solace", sub: "tier 3", state: "locked", icon: "◇" },
];

const EDGES: MeyGraphEdgeDef[] = [
  { id: "e1", from: "spark", to: "flame" },
  { id: "e2", from: "spark", to: "ember" },
  { id: "e3", from: "flame", to: "inferno" },
  { id: "e4", from: "flame", to: "emberfall" },
  { id: "e5", from: "ember", to: "cinder" },
  { id: "e6", from: "ember", to: "sunfire" },
  { id: "e7", from: "inferno", to: "pyre" },
  { id: "e8", from: "emberfall", to: "solace" },
];

const TREES: MeyTreeViewItem[] = [
  {
    id: "research",
    label: "Research",
    children: [
      { id: "research-fire", label: "Fire path" },
      { id: "research-water", label: "Water path" },
    ],
  },
  {
    id: "skills",
    label: "Skills",
    children: [
      { id: "skills-combat", label: "Combat" },
      { id: "skills-craft", label: "Craft" },
    ],
  },
  { id: "tech", label: "Tech" },
];

function nodeFields(node: MeyGraphNodeDef | undefined): MeyInspectorField[] {
  if (!node) return [{ id: "none", label: "Node", type: "text", value: "—", group: "Node" }];
  return [
    { id: "label", label: "Label", type: "text", value: node.label, group: "Node" },
    { id: "sub", label: "Subtitle", type: "text", value: node.sub ?? "", group: "Node" },
    { id: "state", label: "State", type: "select", value: node.state ?? "available", options: ["locked", "available", "unlocked"], group: "Node" },
    { id: "x", label: "X", type: "number", value: Math.round(node.x), group: "Position" },
    { id: "y", label: "Y", type: "number", value: Math.round(node.y), group: "Position" },
    { id: "width", label: "Width", type: "number", value: node.width ?? 132, group: "Position" },
  ];
}

/**
 * The tree forge — the tree seat's engine page.
 *
 * Left = the vault of trees, center = the node canvas (pan/zoom), right =
 * the node inspector. v1 browses and looks; editing lands with the DSL.
 */
export default function TreesStage() {
  const [selectedNode, setSelectedNode] = useState<string | null>("flame");
  const node = NODES.find((n) => n.id === selectedNode);

  return (
    <MeyEditorShell element="lightning">
      <MeyWorkbench
        element="lightning"
        left={{
          title: "Trees",
          children: (
            <MeyTreeView element="lightning" items={TREES} defaultExpanded={["research"]} label="Trees" />
          ),
        }}
        center={{
          bare: true,
          children: (
            <MeyGraphCanvas
              element="lightning"
              nodes={NODES}
              edges={EDGES}
              value={selectedNode}
              onSelect={setSelectedNode}
              label="Research tree"
            />
          ),
        }}
        right={{
          title: "Inspector",
          children: <MeyInspector element="lightning" title="Node" fields={nodeFields(node)} />,
        }}
      />
    </MeyEditorShell>
  );
}
