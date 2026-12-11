/**
 * The fictional opened workspace for the MeyCode round-7 recreation.
 * All file contents are original demo material written for this app.
 */

export type FileKind = "tsx" | "ts" | "json" | "text" | "bash";

export interface WorkspaceFile {
  id: string;
  /** Path shown in breadcrumbs / tab tooltip. */
  path: string;
  name: string;
  kind: FileKind;
  /** Status-bar language label. */
  languageLabel: string;
  content: string;
}

export const FILE_CHIP_COLORS: Record<FileKind, string> = {
  tsx: "#3178c6",
  ts: "#3178c6",
  json: "#cbcb41",
  text: "#519aba",
  bash: "#f1e05a",
};

export const FILE_CHIP_TEXT: Record<FileKind, string> = {
  tsx: "TSX",
  ts: "TS",
  json: "{}",
  text: "MD",
  bash: "ENV",
};

const APP_TSX = `import { useEffect, useState } from "react";
import { fetchCounter, saveCounter } from "./lib/api";
import { CounterButton } from "./components/CounterButton";

interface CounterProps {
  initial: number;
  step?: number;
}

export function App({ initial, step = 1 }: CounterProps) {
  const [count, setCount] = useState(initial);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetchCounter().then((value) => {
      if (live) setCount(value);
    });
    return () => {
      live = false;
    };
  }, []);

  const persist = async () => {
    const stamp = await saveCounter(count);
    setSavedAt(stamp);
  };

  return (
    <main className="counter-app">
      <h1>Counter</h1>
      <p className="counter-app__value">{count}</p>
      <CounterButton onPress={() => setCount(count + step)}>
        Increment by {step}
      </CounterButton>
      <button type="button" onClick={persist}>
        Save
      </button>
      {savedAt && <p>Saved at {savedAt}</p>}
    </main>
  );
}
`;

const COUNTER_BUTTON = `interface CounterButtonProps {
  children: string;
  onPress: () => void;
}

export function CounterButton({ children, onPress }: CounterButtonProps) {
  return (
    <button type="button" className="counter-button" onClick={onPress}>
      {children}
    </button>
  );
}
`;

const API_TS = `const BASE_URL = "http://localhost:4310";

interface CounterResponse {
  value: number;
  savedAt: string;
}

// Demo transport: the real client talks to the counter service.
export async function fetchCounter(): Promise<number> {
  const response = await fetch(\`\${BASE_URL}/counter\`);
  const data = (await response.json()) as CounterResponse;
  return data.value;
}

export async function saveCounter(value: number): Promise<string> {
  const response = await fetch(\`\${BASE_URL}/counter\`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ value }),
  });
  const data = (await response.json()) as CounterResponse;
  return data.savedAt;
}
`;

const PACKAGE_JSON = `{
  "name": "meymatrix-site",
  "private": true,
  "version": "0.4.2",
  "type": "module",
  "scripts": {
    "dev": "vite --port 4310",
    "build": "tsc && vite build",
    "lint": "eslint src"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vite": "^6.0.0"
  }
}
`;

const README_MD = `# meymatrix-site

A small demo workspace opened inside the MeyCode recreation.

## Running locally

1. Install dependencies with \`pnpm install\`.
2. Start the dev server with \`pnpm dev\`.
3. Open the printed local URL in your browser.

## Layout

- \`src/App.tsx\` — the counter demo component.
- \`src/components/\` — presentational building blocks.
- \`src/lib/api.ts\` — the counter service client.

Everything in this folder is original sample material.
`;

const ENV_LOCAL = `# Local demo settings — never commit real secrets.
VITE_API_BASE=http://localhost:4310
VITE_COUNTER_STEP=1
VITE_FEATURE_PREVIEW=false
`;

export const WELCOME_ID = "welcome";
export const SETTINGS_ID = "settings";

export const FILES: WorkspaceFile[] = [
  {
    id: "src/App.tsx",
    path: "src / App.tsx",
    name: "App.tsx",
    kind: "tsx",
    languageLabel: "TypeScript React",
    content: APP_TSX,
  },
  {
    id: "src/components/CounterButton.tsx",
    path: "src / components / CounterButton.tsx",
    name: "CounterButton.tsx",
    kind: "tsx",
    languageLabel: "TypeScript React",
    content: COUNTER_BUTTON,
  },
  {
    id: "src/lib/api.ts",
    path: "src / lib / api.ts",
    name: "api.ts",
    kind: "ts",
    languageLabel: "TypeScript",
    content: API_TS,
  },
  {
    id: "package.json",
    path: "package.json",
    name: "package.json",
    kind: "json",
    languageLabel: "JSON",
    content: PACKAGE_JSON,
  },
  {
    id: "README.md",
    path: "README.md",
    name: "README.md",
    kind: "text",
    languageLabel: "Markdown",
    content: README_MD,
  },
  {
    id: ".env.local",
    path: ".env.local",
    name: ".env.local",
    kind: "bash",
    languageLabel: "Properties",
    content: ENV_LOCAL,
  },
];

export function fileById(id: string): WorkspaceFile | undefined {
  return FILES.find((f) => f.id === id);
}

/** Explorer tree shape (icons are attached by the view layer). */
export interface TreeNode {
  id: string;
  label: string;
  fileId?: string;
  children?: TreeNode[];
}

export const EXPLORER_TREE: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "src/components",
        label: "components",
        children: [
          { id: "n-counterbutton", label: "CounterButton.tsx", fileId: "src/components/CounterButton.tsx" },
        ],
      },
      {
        id: "src/lib",
        label: "lib",
        children: [{ id: "n-api", label: "api.ts", fileId: "src/lib/api.ts" }],
      },
      { id: "n-app", label: "App.tsx", fileId: "src/App.tsx" },
    ],
  },
  { id: "n-package", label: "package.json", fileId: "package.json" },
  { id: "n-readme", label: "README.md", fileId: "README.md" },
  { id: "n-env", label: ".env.local", fileId: ".env.local" },
];

/** Outline symbols per file (Explorer OUTLINE section). */
export const OUTLINE_SYMBOLS: Record<string, { id: string; label: string; icon: string }[]> = {
  "src/App.tsx": [
    { id: "o-app", label: "App", icon: "ƒ" },
    { id: "o-props", label: "CounterProps", icon: "◆" },
    { id: "o-count", label: "count", icon: "◦" },
    { id: "o-persist", label: "persist", icon: "ƒ" },
  ],
  "src/components/CounterButton.tsx": [
    { id: "o-btn", label: "CounterButton", icon: "ƒ" },
    { id: "o-btn-props", label: "CounterButtonProps", icon: "◆" },
  ],
  "src/lib/api.ts": [
    { id: "o-base", label: "BASE_URL", icon: "◦" },
    { id: "o-fetch", label: "fetchCounter", icon: "ƒ" },
    { id: "o-save", label: "saveCounter", icon: "ƒ" },
  ],
  "package.json": [{ id: "o-pkg", label: "meymatrix-site", icon: "{}" }],
  "README.md": [
    { id: "o-readme-title", label: "meymatrix-site", icon: "#" },
    { id: "o-readme-run", label: "Running locally", icon: "#" },
    { id: "o-readme-layout", label: "Layout", icon: "#" },
  ],
  ".env.local": [{ id: "o-env", label: "VITE_API_BASE", icon: "◦" }],
};
