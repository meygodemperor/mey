import Link from "next/link";
import { ELEMENTS } from "@meymatrix/ui/elements";
import { MEYMATRIX_EXPLORER } from "@meymatrix/ui/explorer";
import { MeyCard } from "@meymatrix/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

/** shadcn usages to retire as Mey ports land. Chrome only — content stays Mey. */
const MIGRATION_DEBT: { shadcn: string; replacement: string; where: string }[] = [
  { shadcn: "Button", replacement: "MeyButton — ported, fallback live in chrome", where: "site chrome" },
  { shadcn: "Card", replacement: "MeyCard — ported, fallback live in chrome", where: "site chrome" },
  { shadcn: "Input", replacement: "MeyField (not yet ported)", where: "sidebar search" },
  { shadcn: "Tabs", replacement: "future Mey tabs", where: "component pages" },
  { shadcn: "Badge", replacement: "MeyTag (not yet ported)", where: "status + labels" },
  { shadcn: "Separator", replacement: "future Mey divider", where: "layout" },
  { shadcn: "lib/utils cn", replacement: "stays — site chrome, not a Mey component", where: "site-wide" },
];

export default function IntroPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">MeyMatrix UI</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          The Mey element library: twelve elements, their emblem geometry, and the{" "}
          <code className="rounded bg-muted px-1">MeyEye</code> — living by default, static
          mark with the emblem flag. This site documents it; its chrome swaps to Mey*
          as ports land — MeyButton and MeyCard are live, under the shadow element.
        </p>
      </div>

      <MeyCard>
        <div className="space-y-3 p-6">
          <h2 className="text-base font-semibold">Install</h2>
          <p className="text-sm text-muted-foreground">Source-only workspace package; the host bundler compiles it.</p>
          <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
            pnpm add @meymatrix/ui@workspace:*
          </pre>
          <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
{`import { MeyEye, MeyEmblem, MeyProvider } from "@meymatrix/ui";

<MeyProvider element="air">
  <MeyEye size={220} />
  <MeyEmblem element="sun" size={120} />
</MeyProvider>`}
          </pre>
        </div>
      </MeyCard>

      <div>
        <h2 className="mb-3 text-xl font-semibold tracking-tight">Elements</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {ELEMENTS.map((e) => (
            <div key={e.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
              <span
                className="inline-block h-4 w-4 rounded-full border"
                style={{ backgroundColor: e.accent }}
              />
              <span className="font-medium">{e.label}</span>
              <span className="text-xs text-muted-foreground">{e.accent}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-xl font-semibold tracking-tight">Components</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {MEYMATRIX_EXPLORER.map((e) => (
            <Link key={e.id} href={`/docs/components/${e.id}`}>
              <MeyCard interactive className="h-full">
                <div className="space-y-1.5 p-6">
                  <h3 className="flex items-center gap-2 text-base font-semibold">
                    {e.name}
                    {e.status && <Badge variant="secondary">{e.status}</Badge>}
                  </h3>
                  <p className="text-sm text-muted-foreground">{e.description}</p>
                </div>
              </MeyCard>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-xl font-semibold tracking-tight">Migration debt</h2>
        <p className="mb-3 max-w-2xl text-sm text-muted-foreground">
          Every shadcn primitive below retires when its Mey counterpart ports. MeyEye
          appears strictly as documented content, never as chrome.
        </p>
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-3 py-2 font-medium">shadcn usage</th>
                <th className="px-3 py-2 font-medium">Mey replacement</th>
                <th className="px-3 py-2 font-medium">Where</th>
              </tr>
            </thead>
            <tbody>
              {MIGRATION_DEBT.map((d) => (
                <tr key={d.shadcn} className="border-b last:border-0">
                  <td className="px-3 py-2 font-mono text-xs">{d.shadcn}</td>
                  <td className="px-3 py-2 text-xs">{d.replacement}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">{d.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Separator />
      <p className="text-xs text-muted-foreground">
        Greenfield library — depends on no @meygod/* package.
      </p>
    </div>
  );
}
