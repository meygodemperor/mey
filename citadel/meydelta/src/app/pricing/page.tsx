import { MeyButton, MeyCard, MeyTable } from "@meymatrix/ui";
import { PRICING_ROWS } from "@/lib/content";

const PLANS = [
  {
    name: "Hobby", price: "$0", note: "The perfect starting place for your web app.", cta: "Start deploying", featured: false,
    features: ["Unlimited deployments", "Preview deployments for every branch", "100 GB fast data transfer", "Community support"],
  },
  {
    name: "Pro", price: "$20", note: "Everything you need to build and scale your app.", cta: "Start Pro trial", featured: true,
    features: ["$20 monthly usage credit included", "Fluid compute, billed per Active CPU", "Observability events retained 30 days", "Priority builds and support"],
  },
  {
    name: "Enterprise", price: "Custom", note: "Security, performance, observability, and platform SLAs.", cta: "Talk to sales", featured: false,
    features: ["SSO/SAML and audit logs", "Secure compute + private networking", "Rolling releases and instant rollback at scale", "24/7 support with SLAs"],
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-14">
      <header className="grid justify-items-center gap-4 text-center">
        <h1 className="font-heading text-5xl font-bold tracking-tight sm:text-6xl">Pricing</h1>
        <p className="max-w-xl opacity-70">
          Start free. Scale when you ship. Pay for active CPU — never for waiting on a model response.
        </p>
      </header>

      <section aria-label="Plans" className="grid gap-5 sm:grid-cols-3">
        {PLANS.map((p) => (
          <MeyCard key={p.name} className={p.featured ? "border-white" : undefined} style={p.featured ? { borderColor: "#ededed" } : undefined}>
            <p className="font-mono text-xs tracking-[0.2em] uppercase" style={{ color: "var(--mey-text-muted)" }}>{p.name}</p>
            <p className="mt-3 font-heading text-5xl font-bold tracking-tight">
              {p.price}
              {p.price !== "Custom" && <span className="text-base font-normal opacity-60"> / mo</span>}
            </p>
            <p className="mt-3 opacity-70">{p.note}</p>
            <ul className="mt-4 grid gap-2 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span aria-hidden="true" style={{ color: "var(--mey-accent)" }}>✓</span>
                  <span className="opacity-85">{f}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5">
              <MeyButton variant={p.featured ? "default" : "secondary"} className="w-full">{p.cta}</MeyButton>
            </div>
          </MeyCard>
        ))}
      </section>

      <section aria-label="Plan comparison" className="grid gap-4">
        <h2 className="font-heading text-3xl font-bold tracking-tight">Compare plans</h2>
        <MeyTable
          caption="Core platform allowances by plan"
          columns={[
            { key: "feat", label: "Feature" },
            { key: "hobby", label: "Hobby", align: "center" },
            { key: "pro", label: "Pro", align: "center" },
            { key: "ent", label: "Enterprise", align: "center" },
          ]}
          rows={PRICING_ROWS}
        />
        <p className="text-sm opacity-60">
          Prices in USD, excluding taxes. Hobby includes the first deploy without an account — claim it to a free plan any time.
        </p>
      </section>
    </div>
  );
}
