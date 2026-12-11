/**
 * Types for mey.manifest.mjs — the single hand-edited source. The generator
 * (scripts/gen.mjs) is plain Node and reads the .mjs directly; this
 * declaration exists so TypeScript tests can import it.
 */
declare const entries: Record<
  string,
  {
    category: "control" | "surface" | "nav" | "identity" | "ambient" | "pattern" | "workbench" | "editor";
    status?: "stable" | "experimental";
    subpath?: string;
    css?: string;
    unresolved?: boolean;
    pkg?: string;
  }
>;

declare const themes: Record<
  string,
  { label: string; identity: string; modes: string[]; extends: string; css: string; status: string }
>;

export { entries, themes };

declare const exports: Record<string, { kind: string; subpath?: string; css?: string }>;
export { exports };
