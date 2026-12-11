import { MeyCard, MeySourceView } from "@meymatrix/ui";
import { TERMINAL_SNIPPET } from "@/lib/content";

const CONFIG_SNIPPET = `# meydelta.json — project identity + framework
{
  "name": "storefront-web",
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "regions": ["iad1", "fra1"]
}`;

const STEPS = [
  { n: "01", title: "Install the CLI", body: "One global install, one login. Your agent can do this step for you — it asks before it touches your account." },
  { n: "02", title: "Deploy the directory", body: "Run the deploy command in your project root. You get a production URL in under a minute, no configuration required." },
  { n: "03", title: "Connect your agent", body: "Add the MCP server and skills so your coding agent can check logs, trigger deploys, and open pull requests — read-only until you approve." },
];

export default function DocsPage() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-10 px-6 py-14">
      <header>
        <p className="font-mono text-xs tracking-[0.2em] uppercase" style={{ color: "var(--mey-accent)" }}>Documentation / quickstart</p>
        <h1 className="mt-2 font-heading text-5xl font-bold tracking-tight">Deploy in three moves</h1>
      </header>

      <ol className="grid gap-px overflow-hidden rounded-xl border sm:grid-cols-3" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-line)" }}>
        {STEPS.map((s) => (
          <li key={s.n} className="grid content-start gap-3 p-6" style={{ background: "var(--mey-surface)" }}>
            <p className="font-mono text-sm" style={{ color: "var(--mey-accent)" }}>{s.n}</p>
            <h2 className="font-heading text-xl font-bold">{s.title}</h2>
            <p className="text-sm opacity-70">{s.body}</p>
          </li>
        ))}
      </ol>

      <section aria-label="Terminal setup" className="grid gap-3">
        <h2 className="font-heading text-2xl font-bold">From your terminal</h2>
        <MeySourceView value={TERMINAL_SNIPPET} language="text" />
      </section>

      <section aria-label="Project configuration" className="grid gap-3">
        <h2 className="font-heading text-2xl font-bold">Project configuration</h2>
        <MeyCard>
          <MeySourceView value={CONFIG_SNIPPET} language="json" />
        </MeyCard>
        <p className="text-sm opacity-70">
          Zero-config for frameworks we know by name; everything else is a build command and an output directory away.
        </p>
      </section>
    </div>
  );
}
