"use client";

import { MEYMATRIX_EXPLORER, type MeyExplorerEntry } from "@meymatrix/ui/explorer";
import { MeyCard } from "@meymatrix/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TestPanel } from "@/components/test-panel";
import { CustomizePanel } from "@/components/customize-panel";

const USAGE: Record<string, string> = {
  MeyEye: `import { MeyEye } from "@meymatrix/ui/eye";

// explicit element
<MeyEye element="wheel" size={220} />

// static mark — no follow, no blink
<MeyEye element="sun" size={120} emblem />

// or ambient default for the tree
import { MeyProvider } from "@meymatrix/ui/provider";
<MeyProvider element="air">
  <MeyEye />
</MeyProvider>`,
  MeyGlyph: `import { MeyGlyph } from "@meymatrix/ui/glyph";

// one hand-drawn glyph, stroked in the ambient color
<MeyGlyph element="sun" size={120} />

// or ambient default for the tree
import { MeyProvider } from "@meymatrix/ui/provider";
<MeyProvider element="air">
  <MeyGlyph />
</MeyProvider>`,
  MeyGateway: `import { MeyGateway } from "@meymatrix/ui/gateway";

// the mandala — eye size derives from the gateway width
<MeyGateway width={444} />

// static marks
<MeyGateway width={444} emblem />

// hand-drawn glyphs in the same twelve seats
<MeyGateway width={444} glyph />`,
  MeyAxial: `import { MeyAxial } from "@meymatrix/ui/axial";

// sun seating, living
<MeyAxial origin="sun" width={444} />

// lightning seating, static
<MeyAxial origin="lightning" width={444} emblem />`,
  MeyAxialCarousel: `import { MeyAxialCarousel } from "@meymatrix/ui/carousel";

// sun preset, wrapping
<MeyAxialCarousel origin="sun" />

// explicit elements, null origin
<MeyAxialCarousel origin={null} elements={["fire", "water", "earth"]} />

// gateway origin — all twelve in mandala order
<MeyAxialCarousel origin="gateway" />`,
  MeyButton: `import { MeyButton } from "@meymatrix/ui/button";

// shadow fallback — shadcn's classes over shadow's tokens
<MeyButton element="shadow">Ember</MeyButton>

// fire re-voices every variant in cult gold
<MeyButton element="fire" variant="secondary">Ember</MeyButton>

// or ambient default for the tree
import { MeyProvider } from "@meymatrix/ui/provider";
<MeyProvider element="air">
  <MeyButton>Ember</MeyButton>
</MeyProvider>`,
  MeyCard: `import { MeyCard } from "@meymatrix/ui/card";

// shadow fallback — shadcn's frame over shadow's tokens
<MeyCard element="shadow" interactive>
  <div className="p-6">…</div>
</MeyCard>

// fire goes gold-glass, sun goes flat canon
<MeyCard element="fire">…</MeyCard>`,
  MeyAxialNav: `import { MeyAxialNav } from "@meymatrix/ui/nav";

// lightning seating, selection enthroned center
<MeyAxialNav origin="lightning" />

// controlled selection driving the theme
import { MeyProvider } from "@meymatrix/ui/provider";
<MeyProvider element="air">
  <MeyAxialNav origin="sun" value="fire" onChange={setElement} />
</MeyProvider>`,
};

function PropsTable({ entry }: { entry: MeyExplorerEntry }) {
  if (!entry.props?.length) return <p className="text-sm text-muted-foreground">No props.</p>;
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b text-xs text-muted-foreground">
            <th className="px-3 py-2 font-medium">Prop</th>
            <th className="px-3 py-2 font-medium">Type</th>
            <th className="px-3 py-2 font-medium">Default</th>
            <th className="px-3 py-2 font-medium">Description</th>
          </tr>
        </thead>
        <tbody>
          {entry.props.map((p) => (
            <tr key={p.name} className="border-b last:border-0">
              <td className="px-3 py-2 font-mono text-xs">{p.name}</td>
              <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{p.type}</td>
              <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{p.default ?? "—"}</td>
              <td className="px-3 py-2 text-xs">{p.description ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ComponentDocs({ id }: { id: string }) {
  const entry = MEYMATRIX_EXPLORER.find((e) => e.id === id);
  if (!entry) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
          {entry.name}
          {entry.status && <Badge variant="secondary">{entry.status}</Badge>}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{entry.description}</p>
      </div>
      <Tabs defaultValue="preview">
        <TabsList>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="props">Props</TabsTrigger>
          <TabsTrigger value="usage">Usage</TabsTrigger>
          <TabsTrigger value="test">Test</TabsTrigger>
          <TabsTrigger value="customize">Customize</TabsTrigger>
        </TabsList>
        <TabsContent value="preview" className="space-y-4">
          {entry.examples?.map((ex) => (
            <MeyCard key={ex.title}>
              <div className="space-y-3 p-6">
                <h3 className="text-base font-semibold">{ex.title}</h3>
                {ex.render()}
              </div>
            </MeyCard>
          ))}
        </TabsContent>
        <TabsContent value="props">
          <PropsTable entry={entry} />
        </TabsContent>
        <TabsContent value="usage">
          <pre className="overflow-x-auto rounded-md bg-muted p-4 text-xs leading-relaxed">
            {USAGE[entry.id] ?? `import { ${entry.id} } from "@meymatrix/ui";`}
          </pre>
        </TabsContent>
        <TabsContent value="test">
          <TestPanel entry={entry} />
        </TabsContent>
        <TabsContent value="customize">
          <CustomizePanel entry={entry} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
