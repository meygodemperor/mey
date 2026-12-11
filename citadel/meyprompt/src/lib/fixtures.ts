/**
 * Demo fixture data in the real V2 API shapes — used when no OpenCode
 * server answers, so the replica's UI (and screenshots) stay verifiable.
 * Content is invented sample material, never captured transcripts.
 */
import type {
  AgentInfo, CommandInfo, DiffFile, FormInfo, ModelInfo,
  PermissionRequest, ProjectInfo, ProviderInfo, SessionInfo, SessionMessage, UsageInfo,
} from "./opencode";

const now = Date.now();
const HOUR = 3_600_000;

export const FIXTURE_PROJECTS: ProjectInfo[] = [
  { id: "demo-proj-mey", canonical: "/mey", vcs: "git", time: { updated: now - HOUR } },
  { id: "demo-proj-notes", canonical: "/home/user/notes", time: { updated: now - 26 * HOUR } },
];

export const FIXTURE_SESSIONS: SessionInfo[] = [
  {
    id: "demo-ses-design", title: "Design the launch page", projectID: "demo-proj-mey", agent: "build",
    model: { id: "muse-ember-1.1-free", providerID: "opencode-go" },
    tokens: { input: 41200, output: 6800, reasoning: 1200, cache: { read: 38000, write: 0 } },
    time: { created: now - 2 * HOUR, updated: now - 12 * 60_000 },
    location: { directory: "/mey" },
  },
  {
    id: "demo-ses-research", title: "Research pricing pages", projectID: "demo-proj-mey", agent: "build",
    model: { id: "muse-ember-1.1-free", providerID: "opencode-go" },
    tokens: { input: 28900, output: 5100, reasoning: 900, cache: { read: 21000, write: 0 } },
    time: { created: now - 5 * HOUR, updated: now - 2 * HOUR },
    location: { directory: "/mey" },
  },
  {
    id: "demo-ses-notes", title: "Organize meeting notes", projectID: "demo-proj-notes", agent: "plan",
    model: { id: "muse-ember-1.1-free", providerID: "opencode-go" },
    tokens: { input: 9700, output: 2200, reasoning: 300, cache: { read: 8000, write: 0 } },
    time: { created: now - 30 * HOUR, updated: now - 26 * HOUR },
    location: { directory: "/home/user/notes" },
  },
];

export const FIXTURE_MESSAGES: SessionMessage[] = [
  {
    id: "demo-msg-1", type: "user", time: { created: now - 2 * HOUR },
    text: "Design a launch page for a small studio tool. Read the current homepage copy first, then draft the hero section and pricing table.",
  },
  {
    id: "demo-msg-2", type: "assistant", time: { created: now - 2 * HOUR + 4000 }, agent: "build",
    model: { id: "muse-ember-1.1-free", providerID: "opencode-go" },
    content: [
      { type: "reasoning", text: "The homepage copy sets the tone; the pricing table needs three tiers derived from the feature list." },
      { type: "text", text: "I'll start from the existing copy and structure, then draft the hero and pricing sections." },
      {
        type: "tool", id: "demo-call-1", name: "read",
        state: { status: "completed", input: { path: "src/content/home.md" }, content: [{ type: "text", text: "# Studio tool\n\nShip calm software for small teams." }] },
      },
      {
        type: "tool", id: "demo-call-2", name: "shell",
        state: {
          status: "completed",
          input: { command: "ls src/components | head -20", workdir: "/mey" },
          content: [{ type: "text", text: "Hero.tsx\nPricing.tsx\nFooter.tsx" }],
        },
      },
    ],
  },
  {
    id: "demo-msg-3", type: "assistant", time: { created: now - 2 * HOUR + 9000 }, agent: "build",
    model: { id: "muse-ember-1.1-free", providerID: "opencode-go" },
    content: [
      { type: "tool", id: "demo-call-3", name: "task", state: { status: "completed", input: { description: "Survey competitor pricing layouts", subagent_type: "explore", prompt: "Find three pricing table layouts and summarize their structure." }, content: [{ type: "text", text: "Child session ses_demo_child finished. Summary attached." }], metadata: { sessionID: "demo-ses-child" } } },
      { type: "text", text: "## Hero draft\n\n**Calm software for small teams.**\n\n- One workspace, no sprawl\n- Pricing that scales with seats, not surprises\n\n```tsx\nexport function Hero() {\n  return <section>…</section>;\n}\n```\n\nThe pricing table below uses three tiers derived from the feature list in the copy doc." },
    ],
  },
];

export const FIXTURE_CHILD_MESSAGES: SessionMessage[] = [
  { id: "demo-child-1", type: "user", time: { created: now - 2 * HOUR + 6000 }, text: "Find three pricing table layouts and summarize their structure." },
  {
    id: "demo-child-2", type: "assistant", time: { created: now - 2 * HOUR + 8000 }, agent: "explore",
    model: { id: "muse-ember-1.1-free", providerID: "opencode-go" },
    content: [
      { type: "tool", id: "demo-child-call", name: "grep", state: { status: "completed", input: { pattern: "pricing|tiers", path: "src" }, content: [{ type: "text", text: "3 matches in 2 files" }] } },
      { type: "text", text: "Three layouts surveyed: (1) three-column cards with a highlighted middle tier, (2) a single comparison table, (3) usage-based slider with live estimate." },
    ],
  },
];

export const FIXTURE_DIFF: DiffFile[] = [
  {
    file: "src/content/home.md",
    patch: [
      "diff --git a/src/content/home.md b/src/content/home.md",
      "--- a/src/content/home.md",
      "+++ b/src/content/home.md",
      "@@ -1,3 +1,4 @@",
      " # Studio tool",
      " ",
      "-Ship software for teams.",
      "+Ship calm software for small teams.",
      "+Pricing that scales with seats, not surprises.",
    ].join("\n"),
  },
  {
    file: "src/components/Pricing.tsx",
    patch: [
      "diff --git a/src/components/Pricing.tsx b/src/components/Pricing.tsx",
      "--- a/src/components/Pricing.tsx",
      "+++ b/src/components/Pricing.tsx",
      "@@ -4,2 +4,5 @@",
      " export function Pricing() {",
      "-  return <div>TODO</div>;",
      "+  const tiers = ['Solo', 'Team', 'Studio'];",
      "+  return <div>{tiers.join(' · ')}</div>;",
      " }",
    ].join("\n"),
  },
];

export const FIXTURE_USAGE: UsageInfo = {
  estimatedTotal: 49_200,
  window: { measured: 48_100, limit: 1_048_576, lastOutput: 680, lastReasoning: 120 },
  cache: {
    last: { input: 1_240, cacheRead: 46_860, cacheWrite: 0 },
    session: { input: 41_200, cacheRead: 38_000, cacheWrite: 0 },
  },
};

export const FIXTURE_PROVIDERS: ProviderInfo[] = [
  { id: "opencode-go", name: "OpenCode Go", activation: "auto" },
  { id: "openrouter", name: "OpenRouter", activation: "environment" },
  { id: "cerebras", name: "Cerebras", activation: "api-key" },
];

export const FIXTURE_MODELS: ModelInfo[] = [
  { id: "muse-ember-1.1-free", providerID: "opencode-go", name: "Muse Ember 1.1 Free", limit: { context: 1_048_576 } },
  { id: "muse-ember-1.1-pro", providerID: "opencode-go", name: "Muse Ember 1.1 Pro", limit: { context: 1_048_576 } },
  { id: "llama-3.3-70b", providerID: "cerebras", name: "Llama 3.3 70B", limit: { context: 131_072 } },
];

export const FIXTURE_AGENTS: AgentInfo[] = [
  { id: "build", name: "Build", mode: "primary", description: "The default agent. Executes tools based on configured permissions." },
  { id: "plan", name: "Plan", mode: "primary", description: "Plans without executing." },
  { id: "general", name: "General", mode: "subagent" },
  { id: "explore", name: "Explore", mode: "subagent" },
];

export const FIXTURE_COMMANDS: CommandInfo[] = [
  { name: "init", description: "guided AGENTS.md setup" },
  { name: "review", description: "review changes [commit|branch|pr], defaults to uncommitted" },
  { name: "goal", description: "keep working until an objective is met" },
  { name: "automation", description: "create an automation, or list them" },
];

export const FIXTURE_FORMS: FormInfo[] = [
  {
    id: "demo-frm-1",
    title: "Launch page direction",
    fields: [
      {
        key: "tone", type: "string", title: "Tone", required: true,
        options: [
          { value: "calm", label: "Calm", description: "Quiet, confident copy" },
          { value: "bold", label: "Bold", description: "Loud hero, big claims" },
        ],
      },
    ],
    state: { status: "pending" },
  },
];

export const FIXTURE_PERMISSIONS: PermissionRequest[] = [
  { id: "demo-per-1", sessionID: "demo-ses-design", action: "shell", resources: ["npm run build"], message: "Run the production build to verify the new sections compile." },
];

export function fixtureSession(id: string): SessionInfo | undefined {
  if (id === "demo-ses-child") {
    return {
      id, title: "Survey competitor pricing layouts", parentID: "demo-ses-design", projectID: "demo-proj-mey",
      agent: "explore", model: { id: "muse-ember-1.1-free", providerID: "opencode-go" },
      tokens: { input: 3200, output: 640, reasoning: 120, cache: { read: 2100, write: 0 } },
      time: { created: now - 2 * HOUR + 6000, updated: now - 2 * HOUR + 8000 },
      location: { directory: "/mey" },
    };
  }
  return FIXTURE_SESSIONS.find((s) => s.id === id);
}

export function fixtureMessages(id: string): SessionMessage[] {
  if (id === "demo-ses-child") return FIXTURE_CHILD_MESSAGES;
  return FIXTURE_MESSAGES;
}
