/** Static front-end content for the loop-test app (original copy throughout). */

export interface Deployment {
  id: string;
  name: string;
  branch: string;
  env: "production" | "preview";
  status: "ready" | "building" | "error";
  time: string;
  duration: string;
}

export const DEPLOYMENTS: Deployment[] = [
  { id: "d1", name: "storefront-web", branch: "main", env: "production", status: "ready", time: "2m ago", duration: "38s" },
  { id: "d2", name: "storefront-web", branch: "feat/checkout-v2", env: "preview", status: "building", time: "5m ago", duration: "…" },
  { id: "d3", name: "docs-agent", branch: "agent/fix-links", env: "preview", status: "ready", time: "19m ago", duration: "41s" },
  { id: "d4", name: "checkout-api", branch: "main", env: "production", status: "error", time: "1h ago", duration: "12s" },
  { id: "d5", name: "marketing-site", branch: " redesign/hero", env: "preview", status: "ready", time: "3h ago", duration: "29s" },
];

export interface ConsoleRow { id: string; severity: "error" | "warn" | "info"; message: string; source: string }

export const BUILD_LOGS: ConsoleRow[] = [
  { id: "l1", severity: "info", message: "Build completed in 38s — 1,284ms active CPU billed.", source: "build" },
  { id: "l2", severity: "info", message: "Optimized images: 142 assets, cache hit rate 97%.", source: "cdn" },
  { id: "l3", severity: "warn", message: "checkout-api: function cold start 812ms on iad1.", source: "functions" },
  { id: "l4", severity: "error", message: "Type check failed on feat/checkout-v2 (2 errors).", source: "ci" },
];

export const INSIGHT_NODES = [
  { id: "edge", x: -260, y: 80, label: "Edge network", sub: "35 regions", state: "unlocked" as const, icon: "●" },
  { id: "web", x: -80, y: -120, label: "Web app", sub: "1.2M req/day", state: "unlocked" as const, icon: "▲" },
  { id: "fn", x: 60, y: 60, label: "Functions", sub: "fluid compute", state: "unlocked" as const, icon: "■" },
  { id: "db", x: 260, y: -60, label: "Data layer", sub: "kv + blob", state: "available" as const, icon: "◆" },
  { id: "ai", x: 260, y: 150, label: "AI gateway", sub: "400+ models", state: "available" as const, icon: "○" },
];

export const INSIGHT_EDGES = [
  { id: "i1", from: "edge", to: "web" },
  { id: "i2", from: "web", to: "fn" },
  { id: "i3", from: "fn", to: "db" },
  { id: "i4", from: "fn", to: "ai" },
];

export const PRICING_ROWS: Record<string, string>[] = [
  { feat: "Deployments", hobby: "Unlimited", pro: "Unlimited", ent: "Unlimited" },
  { feat: "Preview deployments", hobby: "Included", pro: "Included", ent: "Included" },
  { feat: "Function invocations", hobby: "1M / month", pro: "Per-second Active CPU", ent: "Custom" },
  { feat: "Fast data transfer", hobby: "100 GB / month", pro: "1 TB / month", ent: "Custom" },
  { feat: "Team seats", hobby: "1 developer", pro: "$20 / seat", ent: "Custom" },
  { feat: "SSO / SAML", hobby: "—", pro: "Add-on", ent: "Included" },
  { feat: "Audit logs", hobby: "—", pro: "—", ent: "Included" },
  { feat: "Support", hobby: "Community", pro: "Priority", ent: "24/7 + SLAs" },
];

export const TERMINAL_SNIPPET = `# Deploy the current directory
npm i -g meydelta
meydelta login
meydelta

# Ship from your coding agent
npx meydelta-mcp add https://mcp.meydelta.example -g`;
