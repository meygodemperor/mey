"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { cn } from "../cn";
import { MeyThemeScope } from "./MeyThemeScope";
import { MeyPropsTable } from "./MeyPropsTable";
import { MEY_EXPLORER, meyExplorerCategories, type MeyExplorerEntry } from "./registry";
import { MeyTag } from "../components/MeyTag";
import { MeyInput } from "../components/MeyField";
import { MeySelect } from "../components/MeyField";

type Tab = "usage" | "props" | "brands" | "styles";

const TABS: { id: Tab; label: string }[] = [
  { id: "usage", label: "Usage" },
  { id: "props", label: "Props" },
  { id: "brands", label: "All brands" },
  { id: "styles", label: "Styles" },
];

export interface MeyExplorerProps {
  /** Brand keys for the "All brands" matrix (from core's `listBrands`). */
  brands?: string[];
  /** Per-brand token overrides for the matrix. */
  brandVars?: Record<string, CSSProperties>;
  /** Entry to select on first render. */
  initialId?: string;
  className?: string;
}

/**
 * MeyExplorer — the interactive component explorer.
 *
 * Framework-agnostic (no Next imports): a host route renders it inside
 * `MeyShell`. Catalogs come from `MEY_EXPLORER`; brands are passed in by the
 * host (core owns the registry). Theme state is local and never touches `:root`.
 */
export function MeyExplorer({ brands = [], brandVars, initialId, className }: MeyExplorerProps) {
  const [activeId, setActiveId] = useState(initialId ?? MEY_EXPLORER[0]?.id ?? "");
  const [tab, setTab] = useState<Tab>("usage");
  const [query, setQuery] = useState("");
  const [motion, setMotion] = useState<"auto" | "full" | "calm" | "off">("auto");
  const [accent, setAccent] = useState("");

  const categories = useMemo(() => meyExplorerCategories(), []);
  const active: MeyExplorerEntry | undefined = useMemo(
    () => MEY_EXPLORER.find((e) => e.id === activeId),
    [activeId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MEY_EXPLORER;
    return MEY_EXPLORER.filter(
      (e) => e.name.toLowerCase().includes(q) || e.description.toLowerCase().includes(q)
    );
  }, [query]);

  const scopeVars: CSSProperties = accent ? ({ "--color-accent": accent } as CSSProperties) : {};

  return (
    <div className={cn("grid gap-6 lg:grid-cols-[240px_1fr]", className)}>
      <aside className="space-y-4">
        <MeyInput
          placeholder="Search components…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search components"
        />
        <nav className="space-y-4" aria-label="Components">
          {categories.map((cat) => {
            const items = filtered.filter((e) => e.category === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat}>
                <p className="mb-1 text-xs font-heading uppercase tracking-wider text-text-muted">{cat}</p>
                <ul className="space-y-0.5">
                  {items.map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveId(e.id);
                          setTab("usage");
                        }}
                        aria-current={e.id === activeId}
                        className={cn(
                          "w-full rounded px-2 py-1.5 text-left text-sm transition-colors",
                          e.id === activeId
                            ? "bg-accent/10 text-accent"
                            : "text-text-muted hover:bg-surface/60 hover:text-text"
                        )}
                      >
                        {e.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>

      <section className="min-w-0 space-y-4">
        {!active ? (
          <p className="text-sm text-text-muted">No component selected.</p>
        ) : (
          <>
            <header className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-heading text-xl uppercase tracking-wider text-text">{active.name}</h2>
                {active.status && <MeyTag tone={active.status === "stable" ? "success" : "warning"}>{active.status}</MeyTag>}
                <MeyTag tone="neutral">{active.category}</MeyTag>
              </div>
              <p className="max-w-prose text-sm text-text-muted">{active.description}</p>
            </header>

            <div role="tablist" aria-label="Detail tabs" className="flex gap-1 border-b border-line">
              {TABS.map((t) => {
                const disabled = t.id === "brands" && brands.length === 0;
                return (
                  <button
                    key={t.id}
                    role="tab"
                    type="button"
                    aria-selected={tab === t.id}
                    disabled={disabled}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
                      tab === t.id
                        ? "border-accent text-accent"
                        : "border-transparent text-text-muted hover:text-text",
                      disabled && "cursor-not-allowed opacity-40"
                    )}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div>
              {tab === "usage" && (
                <div className="space-y-6">
                  {(active.examples ?? []).map((ex) => (
                    <div key={ex.title} className="space-y-2">
                      <p className="text-xs font-heading uppercase tracking-wider text-text-muted">{ex.title}</p>
                      <MeyThemeScope motion={motion} className="rounded-lg border border-line p-6">
                        <div style={scopeVars}>{ex.render()}</div>
                      </MeyThemeScope>
                    </div>
                  ))}
                </div>
              )}

              {tab === "props" && <MeyPropsTable props={active.props ?? []} />}

              {tab === "brands" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {brands.map((b) => (
                    <div key={b} className="space-y-2">
                      <p className="text-xs font-heading uppercase tracking-wider text-text-muted">{b}</p>
                      <MeyThemeScope
                        brand={b}
                        brandVars={brandVars?.[b]}
                        motion={motion}
                        className="rounded-lg border border-line p-6"
                      >
                        <div style={scopeVars}>{(active.examples ?? [])[0]?.render()}</div>
                      </MeyThemeScope>
                    </div>
                  ))}
                </div>
              )}

              {tab === "styles" && (
                <div className="max-w-sm space-y-4">
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="text-xs font-heading uppercase tracking-wider text-text-muted">Motion</span>
                    <MeySelect
                      value={motion}
                      onChange={(e) => setMotion(e.target.value as typeof motion)}
                    >
                      <option value="auto">auto</option>
                      <option value="full">full</option>
                      <option value="calm">calm</option>
                      <option value="off">off</option>
                    </MeySelect>
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="text-xs font-heading uppercase tracking-wider text-text-muted">
                      Accent override
                    </span>
                    <MeyInput
                      type="color"
                      value={accent || "#ff0606"}
                      onChange={(e) => setAccent(e.target.value)}
                      aria-label="Accent override"
                    />
                  </label>
                  <p className="text-xs text-text-muted">
                    Preview-only: these controls scope tokens to the canvas and never touch the host theme.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
