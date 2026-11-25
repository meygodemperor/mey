"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { MeyButton } from "@meygod/core";
import MillgreyMark from "./MillgreyMark";
import {
  AREAS_PRIMARY,
  AREAS_SECONDARY,
  FAQS,
  GALLERY_PLACEHOLDERS,
  MATERIALS,
  PROCESS,
  SERVICES,
} from "@/lib/content";

export const CONTACT = {
  whatsapp: "27000000000", // TODO(owner): replace with MillGrey's real WhatsApp number, e.g. "27821234567"
  email: "hello@millgreywoodworks.co.za", // TODO(owner): replace with real inbox
  hours: "Mon–Fri 08:00–17:00 · Sat 08:00–13:00",
  base: "Bellville, Cape Town",
};

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="ui-label mb-3 text-center">{children}</p>;
}

/* ---------------- Hero ---------------- */
export function Hero() {
  return (
    <section id="top" className="section section--hero">
      <div className="mx-auto w-52 text-text sm:w-64">
        <MillgreyMark fluid />
      </div>
      <p className="mt-1 max-w-full font-logo text-[clamp(1.4rem,8vw,1.875rem)] font-bold uppercase tracking-[0.12em] text-text sm:text-5xl">
        Millgrey Woodworks
      </p>
      <h1
        className="max-w-3xl font-heading text-2xl leading-tight tracking-tight text-text-muted sm:text-3xl"
      >
        Woodworking &amp; Carpentry in Bellville
      </h1>
      <p className="max-w-2xl text-sm text-text-muted">
        Custom furniture, kitchens, built-in cupboards, doors, decking and repairs.
        Serving Durbanville, Parow, Brackenfell, Kuils River and greater Cape Town.
      </p>
      <p className="ui-label">Est. 2023 · Bellville, Cape Town</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <MeyButton brand="millgrey" href="#enquire">
          Request Free Quote
        </MeyButton>
        <MeyButton brand="millgrey" href="#work" className="bg-transparent">
          See Recent Work
        </MeyButton>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.2em] text-text-muted">
        <span>In-house workshop</span>
        <span>Soft-close as standard</span>
        <span>Workmanship guarantee</span>
        <span>Quotes from photos</span>
      </div>
    </section>
  );
}

/* ---------------- Services ---------------- */
export function Services() {
  return (
    <section id="services" className="section">
      <Eyebrow>Services</Eyebrow>
      <h2 className="section-title text-center">What we build</h2>
      <p className="section-subtitle">Six core trades. Every job starts with photos and measurements, ends with a walkthrough.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((s) => (
          <article key={s.id} className="landing-card flex flex-col gap-3 p-6">
            <h3 className="font-heading text-lg font-semibold">{s.title}</h3>
            <p className="text-sm text-text-muted">{s.blurb}</p>
            <ul className="mt-1 space-y-1 text-sm text-text-muted">
              {s.includes.map((i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden="true">—</span>
                  <span>{i}</span>
                </li>
              ))}
            </ul>
            <p className="ui-num mt-auto pt-3 text-xs text-text-muted">{s.timeline}</p>
            <p className="text-xs font-semibold">{s.guide}</p>
            <a href="#enquire" className="mt-1 text-sm font-semibold underline underline-offset-4">
              Enquire about {s.title.toLowerCase()}
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Process ---------------- */
export function Process() {
  return (
    <section id="process" className="section">
      <Eyebrow>Process</Eyebrow>
      <h2 className="section-title text-center">From photos to handover</h2>
      <p className="section-subtitle">Fixed written quote after measure. No surprises on site.</p>
      <ol className="grid gap-4 md:grid-cols-5">
        {PROCESS.map((p) => (
          <li key={p.step} className="landing-card p-5">
            <p className="ui-num text-2xl font-bold">{p.step}</p>
            <h3 className="mt-2 font-heading text-base font-semibold">{p.title}</h3>
            <p className="mt-1 text-sm text-text-muted">{p.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------------- Gallery ---------------- */
const GALLERY_FILTERS = ["All", "Furniture", "Kitchens", "Built-ins", "Decking", "Doors"];

export function Gallery() {
  const [filter, setFilter] = useState("All");
  const items = useMemo(
    () => (filter === "All" ? GALLERY_PLACEHOLDERS : GALLERY_PLACEHOLDERS.filter((g) => g.kind === filter)),
    [filter]
  );
  return (
    <section id="work" className="section">
      <Eyebrow>Recent work</Eyebrow>
      <h2 className="section-title text-center">Built to be touched</h2>
      <p className="section-subtitle">
        Real timber, real rooms. Owner project photos replace these stand-ins over time.
      </p>
      <div className="mb-6 flex flex-wrap justify-center gap-2">
        {GALLERY_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-wider ${
              filter === f ? "border-text bg-text text-bg" : "border-line text-text-muted hover:text-text"
            }`}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((g) => (
          <figure key={g.title} className="landing-card overflow-hidden">
            <div className="relative aspect-[4/3] bg-surface">
              <Image
                src={g.src}
                alt={g.alt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
            </div>
            <figcaption className="p-4">
              <p className="font-heading text-sm font-semibold">{g.title}</p>
              <p className="text-xs text-text-muted">{g.meta}</p>
            </figcaption>
          </figure>
        ))}
      </div>
      {items.length === 0 && (
        <div className="landing-card mt-4 p-6 text-center text-sm text-text-muted">
          Nothing under this filter yet — ask us on WhatsApp and we will send examples.
        </div>
      )}
    </section>
  );
}

/* ---------------- Materials ---------------- */
export function Materials() {
  return (
    <section id="materials" className="section">
      <Eyebrow>Materials &amp; finishes</Eyebrow>
      <h2 className="section-title text-center">Know your timber</h2>
      <p className="section-subtitle">Large choice of wood and finishes. Solid timber costs roughly 3–5× board — we will steer you honestly.</p>
      <div className="landing-card overflow-x-auto p-2 sm:p-4">
        <table className="table-glass">
          <thead>
            <tr>
              <th>Material</th>
              <th>Best for</th>
              <th>Tier</th>
            </tr>
          </thead>
          <tbody>
            {MATERIALS.map((m) => (
              <tr key={m.name}>
                <td className="font-semibold">{m.name}</td>
                <td className="text-text-muted">{m.use}</td>
                <td>
                  <span className="rounded-full border border-line px-2 py-0.5 text-xs">{m.tier}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-center text-sm text-text-muted">
        Finishes: hardwax oil · lacquer · Duco spray · exterior sealants. Low-sheen by default; gloss on request.
      </p>
    </section>
  );
}

/* ---------------- Reviews ---------------- */
export function Reviews() {
  return (
    <section id="reviews" className="section">
      <Eyebrow>Reviews</Eyebrow>
      <h2 className="section-title text-center">Word travels in Bellville</h2>
      <p className="section-subtitle">Google and Snupit reviews will embed here once the profile is linked.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { name: "Neighbour, Eversdal", text: "Tidy site, straight doors, honest timeline. Would use again." },
          { name: "Family, Durbanville", text: "Wardrobes scribed perfectly to wonky walls. Finish is superb." },
          { name: "Client, Parow", text: "Quote from photos, measured once, fitted in a day. No dust left behind." },
        ].map((r) => (
          <blockquote key={r.name} className="landing-card p-6">
            <p className="text-sm">“{r.text}”</p>
            <footer className="mt-3 text-xs text-text-muted">— {r.name}</footer>
          </blockquote>
        ))}
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="section">
      <Eyebrow>FAQ</Eyebrow>
      <h2 className="section-title text-center">Fair questions</h2>
      <p className="section-subtitle">Prices are guide ranges. Your fixed quote follows measure.</p>
      <div className="mx-auto max-w-3xl space-y-2">
        {FAQS.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q} className="landing-card overflow-hidden">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-4 p-5 text-left"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span className="font-heading text-sm font-semibold sm:text-base">{f.q}</span>
                <span aria-hidden="true" className="shrink-0 font-mono text-lg">{isOpen ? "−" : "+"}</span>
              </button>
              {isOpen && <p className="px-5 pb-5 text-sm leading-relaxed text-text-muted">{f.a}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- Enquiry ---------------- */
const PROJECT_TYPES = ["Built-in cupboard / wardrobe", "Kitchen", "Custom furniture", "Doors / frames / trim", "Decking / pergola", "Repair / restoration", "Other"];
const TIMEFRAMES = ["ASAP", "1–3 months", "Flexible"];
const BUDGETS = ["Under R10k", "R10k–R30k", "R30k–R90k", "R90k+", "Not sure yet"];

export function Enquiry() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    whatsappOk: true,
    email: "",
    suburb: "",
    projectType: PROJECT_TYPES[0],
    dimensions: "",
    timeframe: TIMEFRAMES[1],
    budget: BUDGETS[4],
    details: "",
    consent: false,
    marketing: false,
  });
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const message = useMemo(() => {
    const lines = [
      `Hi MillGrey Woodworks, I'm ${form.name || "[name]"} from ${form.suburb || "[suburb]"}.`,
      `Project: ${form.projectType}`,
      form.dimensions ? `Dimensions: ${form.dimensions}` : null,
      `Timeframe: ${form.timeframe} · Budget: ${form.budget}`,
      form.details ? `Details: ${form.details}` : null,
      `Contact: ${form.phone || "[phone]"}${form.email ? ` · ${form.email}` : ""}${form.whatsappOk ? " (WhatsApp OK)" : ""}`,
    ].filter(Boolean);
    return lines.join("\n");
  }, [form]);

  const whatsappHref = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(message)}`;
  const mailtoHref = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`Quote request — ${form.projectType} (${form.suburb || "Cape Town"})`)}&body=${encodeURIComponent(message)}`;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.suburb.trim()) {
      setError("Please add your name, phone and suburb so we can quote.");
      return;
    }
    if (!form.consent) {
      setError("Please tick the POPIA consent box so we may contact you about this enquiry.");
      return;
    }
    setError(null);
    window.open(whatsappHref, "_blank", "noopener");
  };

  const inputCls =
    "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-text placeholder:text-text-muted focus:border-text focus:outline-none";

  return (
    <section id="enquire" className="section">
      <Eyebrow>Enquire</Eyebrow>
      <h2 className="section-title text-center">Get a free quote</h2>
      <p className="section-subtitle">Photos + rough measurements = fastest quote. We reply within 1 business day. Prefer chat? WhatsApp us directly.</p>
      <form onSubmit={submit} className="landing-card mx-auto grid max-w-3xl gap-4 p-6 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          Name *
          <input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Your name" autoComplete="name" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Phone / WhatsApp *
          <input className={inputCls} value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="082 123 4567" autoComplete="tel" inputMode="tel" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Email (optional)
          <input className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.co.za" autoComplete="email" inputMode="email" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Suburb *
          <input className={inputCls} value={form.suburb} onChange={(e) => set("suburb", e.target.value)} placeholder="e.g. Eversdal, Bellville" autoComplete="address-level2" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Project type
          <select className={inputCls} value={form.projectType} onChange={(e) => set("projectType", e.target.value)}>
            {PROJECT_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Timeframe
          <select className={inputCls} value={form.timeframe} onChange={(e) => set("timeframe", e.target.value)}>
            {TIMEFRAMES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          Rough dimensions
          <input className={inputCls} value={form.dimensions} onChange={(e) => set("dimensions", e.target.value)} placeholder="e.g. wardrobe wall 240W × 240H × 60D cm" />
        </label>
        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          Budget range
          <select className={inputCls} value={form.budget} onChange={(e) => set("budget", e.target.value)}>
            {BUDGETS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          Project details
          <textarea className={inputCls} rows={4} value={form.details} onChange={(e) => set("details", e.target.value)} placeholder="Materials, finishes, inspiration links, access notes… Then attach room photos in WhatsApp." />
        </label>
        <label className="flex items-start gap-2 text-xs text-text-muted sm:col-span-2">
          <input type="checkbox" checked={form.whatsappOk} onChange={(e) => set("whatsappOk", e.target.checked)} className="mt-0.5" />
          Happy to chat on WhatsApp (fastest for photo quotes).
        </label>
        <label className="flex items-start gap-2 text-xs text-text-muted sm:col-span-2">
          <input type="checkbox" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-0.5" />
          <span>
            I consent to MillGrey Woodworks contacting me about my enquiry via phone/WhatsApp/email and storing my
            details for quoting. I can withdraw anytime. We use your details only to respond and quote — never sold.
            See our Privacy Notice below.
          </span>
        </label>
        <label className="flex items-start gap-2 text-xs text-text-muted sm:col-span-2">
          <input type="checkbox" checked={form.marketing} onChange={(e) => set("marketing", e.target.checked)} className="mt-0.5" />
          Yes, send me occasional offers (optional, separate from this enquiry).
        </label>
        {error && (
          <p role="alert" className="rounded-lg border border-line bg-surface p-3 text-sm sm:col-span-2">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <MeyButton brand="millgrey" type="submit">
            Send via WhatsApp
          </MeyButton>
          <a href={mailtoHref} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:border-text">
            Send via email instead
          </a>
        </div>
      </form>
    </section>
  );
}

/* ---------------- Contact ---------------- */
export function Contact() {
  return (
    <section id="contact" className="section">
      <Eyebrow>Contact &amp; areas</Eyebrow>
      <h2 className="section-title text-center">Find us in Bellville</h2>
      <p className="section-subtitle">{CONTACT.base} · {CONTACT.hours} · replies within 1 business day.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="landing-card space-y-3 p-6">
          <h3 className="font-heading text-base font-semibold">Talk to the workshop</h3>
          <p className="text-sm text-text-muted">Call, WhatsApp or email — photos welcome.</p>
          <div className="flex flex-wrap gap-3">
            <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer" className="rounded-lg bg-text px-4 py-2 text-sm font-semibold text-bg">
              WhatsApp us
            </a>
            <a href={`mailto:${CONTACT.email}`} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">
              {CONTACT.email}
            </a>
          </div>
          <p className="text-xs text-text-muted">Afrikaans &amp; English welcome.</p>
        </div>
        <div className="landing-card p-6">
          <h3 className="font-heading text-base font-semibold">Service areas</h3>
          <p className="ui-label mt-3">Core — Northern Suburbs</p>
          <p className="mt-1 text-sm text-text-muted">{AREAS_PRIMARY.join(" · ")}</p>
          <p className="ui-label mt-4">Wider Cape Town</p>
          <p className="mt-1 text-sm text-text-muted">{AREAS_SECONDARY.join(" · ")}</p>
        </div>
      </div>
      <div className="landing-card mt-4 p-6 text-xs leading-relaxed text-text-muted">
        <h3 className="font-heading text-sm font-semibold text-text">Privacy notice (POPIA)</h3>
        <p className="mt-2">
          We collect your name, contact details and project info only to respond to your enquiry and prepare a quote.
          Choosing WhatsApp shares data with WhatsApp/Meta under their policy. We keep enquiry details only as long as
          needed for quoting, never sell your info, and you may ask to access, correct or delete it anytime — or
          complain to the Information Regulator. Full Privacy Notice and PAIA manual available on request.
        </p>
      </div>
    </section>
  );
}
