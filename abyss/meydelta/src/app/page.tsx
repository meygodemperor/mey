import { MeyButton, MeyCard, MeyConsole, MeyEye, MeySourceView, MeyTag } from "@meymatrix/ui";
import { BUILD_LOGS, DEPLOYMENTS, TERMINAL_SNIPPET } from "@/lib/content";

const STATUS_COLOR: Record<string, string> = { ready: "#50e3c2", building: "#f5a623", error: "#ee0000" };

export default function HomePage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-16 px-6 py-16 sm:py-24">
      <section className="grid justify-items-center gap-6 text-center">
        <MeyEye element="delta" size={44} />
        <h1 className="font-heading text-6xl leading-none font-bold tracking-tight sm:text-7xl">
          Develop. Preview. <span className="geist-gradient">Deploy.</span>
        </h1>
        <p className="max-w-2xl text-lg opacity-70">
          Push your website, agent, backend, or container to git — or tell your coding agent to ship it.
          Every part works the same for you and your agents, and you never think about the infrastructure underneath.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <MeyButton size="lg">Start deploying</MeyButton>
          <MeyButton size="lg" variant="secondary">Talk to sales</MeyButton>
        </div>
      </section>

      <section aria-label="Deployment console preview" className="overflow-hidden rounded-xl border" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)" }}>
        <div className="flex items-center gap-3 border-b px-4 py-3" style={{ borderColor: "var(--mey-line)" }}>
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full" style={{ background: "#ee0000" }} />
            <span className="size-2.5 rounded-full" style={{ background: "#f5a623" }} />
            <span className="size-2.5 rounded-full" style={{ background: "#50e3c2" }} />
          </span>
          <span className="mx-auto rounded-md border px-3 py-1 text-xs" style={{ borderColor: "var(--mey-line)", color: "var(--mey-text-muted)" }}>
            meydelta.app/dashboard
          </span>
          <span className="w-10" aria-hidden="true" />
        </div>
        <ul>
          {DEPLOYMENTS.slice(0, 3).map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-3 text-sm" style={{ borderColor: "var(--mey-line)" }}>
              <span className="size-2 rounded-full" style={{ background: STATUS_COLOR[d.status] }} aria-hidden="true" />
              <span className="font-semibold">{d.name}</span>
              <span className="rounded border px-1.5 py-0.5 font-mono text-xs" style={{ borderColor: "var(--mey-line)", color: "var(--mey-text-muted)" }}>{d.branch}</span>
              <span className="capitalize opacity-70">{d.env}</span>
              <span className="ml-auto flex items-center gap-4 opacity-70">
                <span>{d.time}</span>
                <span>{d.duration}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="px-2 py-2">
          <MeyConsole rows={BUILD_LOGS.slice(0, 2)} label="Build log preview" />
        </div>
      </section>

      <p className="text-center text-sm tracking-[0.2em] uppercase opacity-50">
        Powering product teams at Northwind · Helios · Arcadia · Kite&amp;Co · Monolith
      </p>

      <section aria-label="How it works" className="grid gap-px overflow-hidden rounded-xl border sm:grid-cols-3" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-line)" }}>
        {[
          { n: "01", title: "Deploy", body: "Push to git, or tell your coding agent to ship it. The CLI, the dashboard, and your agent all land in the same place." },
          { n: "02", title: "Run", body: "Fluid compute runs your app and agents — and pauses the meter while code waits on model responses. Pay only for what runs." },
          { n: "03", title: "Improve", body: "Your agent can review pull requests and investigate production issues, read-only by default, approval before anything ships." },
        ].map((s) => (
          <div key={s.n} className="grid content-start gap-3 p-6" style={{ background: "var(--mey-surface)" }}>
            <p className="font-mono text-sm" style={{ color: "var(--mey-accent)" }}>{s.n}</p>
            <h2 className="font-heading text-2xl font-bold">{s.title}</h2>
            <p className="opacity-70">{s.body}</p>
          </div>
        ))}
      </section>

      <section aria-label="From your terminal" className="grid items-center gap-8 sm:grid-cols-[1fr_1.2fr]">
        <div className="grid gap-4">
          <h2 className="font-heading text-4xl font-bold tracking-tight">Ship from your terminal — or your agent</h2>
          <p className="opacity-70">
            Install the CLI, sign in once, and every deploy after that is one command. Coding agents get the same
            surface through MCP, skills, and a plugin — read the docs, check logs, trigger deploys.
          </p>
          <div className="flex flex-wrap gap-2">
            <MeyTag>CLI</MeyTag>
            <MeyTag variant="outline">MCP server</MeyTag>
            <MeyTag variant="secondary">Agent skills</MeyTag>
          </div>
        </div>
        <MeySourceView value={TERMINAL_SNIPPET} language="text" />
      </section>

      <section aria-label="Platform features" className="grid gap-px overflow-hidden rounded-xl border sm:grid-cols-3" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-line)" }}>
        {[
          { title: "Fluid compute", body: "Functions that scale from zero and bill active CPU only — a 30-second wait on a model costs milliseconds." },
          { title: "AI Gateway", body: "400+ models through one endpoint at provider prices. No markup, budgets and fallbacks included." },
          { title: "Sandbox", body: "Isolated microVMs for code your agents generate — secrets injected by proxy, never by prompt." },
          { title: "Observability", body: "Logs, traces, and speed insights out of the box on every deployment, preview included." },
          { title: "Firewall", body: "Custom WAF rules, rate limiting, and always-on DDoS mitigation on every plan." },
          { title: "Instant rollback", body: "Every deployment is immutable and addressable. Bad release? One click back to the last good one." },
        ].map((f) => (
          <MeyCard key={f.title} className="rounded-none border-0 shadow-none">
            <h3 className="font-heading text-lg font-bold">{f.title}</h3>
            <p className="mt-2 text-sm opacity-70">{f.body}</p>
          </MeyCard>
        ))}
      </section>
    </div>
  );
}
