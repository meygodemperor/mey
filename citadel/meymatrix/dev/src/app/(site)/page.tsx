import Link from "next/link";
import { ELEMENTS } from "@meymatrix/ui/elements";
import { MEYMATRIX_EXPLORER, meyExplorerCategories } from "@meymatrix/ui/explorer";
import { MeyCard } from "@meymatrix/ui/card";
import { MeyTag } from "@meymatrix/ui/tag";
import { MeyDivider } from "@meymatrix/ui/divider";

/** Blurbs for the known topologies; unknown categories render without one. */
const CATEGORY_BLURB: Record<string, string> = {
  Elemental:
    "Resolve one element's geometry and theme — pass element explicitly, or let MeyProvider set the ambient default.",
  Universal:
    "Deliberately compose the full geometry set. An origin or explicit seat list chooses a seating; an element only voices the chrome or a single eye.",
};

export default function IntroPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">MeyMatrix UI</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          The Mey element library: thirteen geometry elements, the wordmark-only{" "}
          <code className="rounded bg-muted px-1">way</code>, and a living{" "}
          <code className="rounded bg-muted px-1">MeyEye</code> that turns static with the
          emblem flag. Elemental is the default for normal web UI; Universal is a deliberate
          composition. This whole site runs on Mey primitives and follows the element selected
          by the floating eye at the bottom right.
        </p>
      </div>

      <MeyCard>
        <div className="space-y-3">
          <h2 className="text-base font-semibold">Install</h2>
          <p className="text-sm text-muted-foreground">Source-only workspace package; the host bundler compiles it.</p>
          <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
            pnpm add @meymatrix/ui@workspace:*
          </pre>
          <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
{`import { MeyEye, MeyGlyph, MeyProvider } from "@meymatrix/ui";

<MeyProvider element="air">
  <MeyEye size={220} />
  <MeyEye element="sun" size={120} emblem />
  <MeyGlyph element="sun" size={120} />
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

      <div className="space-y-8">
        <h2 className="text-xl font-semibold tracking-tight">Components</h2>
        <p className="text-sm text-muted-foreground">
          Every entry below is a Mey primitive. Elemental components are the normal UI set;
          Universal components are only the geometry compositions that earn the name.
        </p>
        {meyExplorerCategories().map((category) => {
          const entries = MEYMATRIX_EXPLORER.filter((e) => e.category === category);
          const blurb = CATEGORY_BLURB[category];
          return (
            <section key={category} className="space-y-3">
              <div>
                <h3 className="text-base font-semibold">{category}</h3>
                {blurb ? <p className="text-sm text-muted-foreground">{blurb}</p> : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {entries.map((e) => (
                  <Link key={e.id} href={`/docs/components/${e.id}`}>
                    <MeyCard interactive className="h-full">
                      <div className="space-y-1.5">
                        <h4 className="flex items-center gap-2 text-base font-semibold">
                          {e.name}
                          {e.status && <MeyTag variant="secondary">{e.status}</MeyTag>}
                        </h4>
                        <p className="text-sm text-muted-foreground">{e.description}</p>
                      </div>
                    </MeyCard>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <MeyDivider />

      <p className="text-xs text-muted-foreground">
        Elemental components voice one element. Universal components compose the geometry set.
      </p>
    </div>
  );
}
