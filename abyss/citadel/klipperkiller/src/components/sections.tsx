"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { MeyButton, MeyCard, MeyDatePicker, MeyLandingHero, meyTodayISO } from "@meymatrix/ui";
import KlipperEye from "./KlipperEye";
import KlipperWordmark from "./KlipperWordmark";
import {
  ADD_ONS,
  CONTACT,
  FAQS,
  PHOTO_CREDIT,
  REVIEWS,
  SERVICES,
  STYLIST_PORTRAIT,
  type Service,
} from "@/lib/content";

const ALL_SERVICES: Service[] = SERVICES.flatMap((g) => g.items);

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="kk-eyebrow">{children}</p>;
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="kk-title mt-2 text-3xl sm:text-5xl">{children}</h2>;
}

function money(price: number, from?: boolean, to?: number) {
  if (to && to !== price) return `R${price}–R${to}`;
  return `${from ? "from " : ""}R${price}`;
}

/* ----------------------------------------------------------------- hero */

export function Hero() {
  return (
    <MeyLandingHero
      element="style"
      id="top"
      offset="5.5rem"
      eye={<KlipperEye fluid />}
      title={
        <div className="text-[clamp(2rem,12vw,6.5rem)] leading-none">
          <KlipperWordmark />
        </div>
      }
      caption={<span className="kk-caption px-6 py-2.5 text-2xl sm:text-3xl">Super Stylist</span>}
      subtitle={
        <>
          Superhero-grade cuts, fades and beard work in Bellville, Cape Town.
          Walk-ins welcome — same-day slots most days.
        </>
      }
      actions={
        <>
          <MeyButton element="style" href="#services" size="lg" className="font-bold uppercase tracking-[0.1em]">
            See services
          </MeyButton>
          <MeyButton
            element="style"
            href="#stylist"
            variant="outline"
            size="lg"
            className="font-bold uppercase tracking-[0.1em]"
          >
            Meet the stylist
          </MeyButton>
        </>
      }
      trust={
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
          {["Walk-ins welcome", "Sanitised tooling", "Kids too", "Bellville · Cape Town"].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      }
    />
  );
}

/* --------------------------------------- services + pricing + booking */

export function Services() {
  const [service, setService] = useState<Service>(ALL_SERVICES[0]);
  const [addOns, setAddOns] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  const chosenAddOns = ADD_ONS.filter((a) => addOns.includes(a.name));
  const addOnTotal = chosenAddOns.reduce((sum, a) => sum + a.price, 0);
  const total = service.price + addOnTotal;
  const totalTo = service.to ? service.to + addOnTotal : undefined;
  const todayISO = meyTodayISO();

  const toggleAddOn = (label: string) =>
    setAddOns((prev) => (prev.includes(label) ? prev.filter((n) => n !== label) : [...prev, label]));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setStatus("error");
      setError("Please add your name and a phone number so we can confirm your slot.");
      return;
    }
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          service: `${service.hero} (${service.name})`,
          price: money(total, service.from, totalTo),
          minutes: String(service.minutes),
          date,
          notes,
          addOns: chosenAddOns.map((a) => a.name),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setStatus("sent");
      } else {
        setStatus("error");
        setError(data.error ?? "Could not send the booking. Please try again.");
      }
    } catch {
      setStatus("error");
      setError("Could not send the booking. Please try again.");
    }
  };

  return (
    <section id="services" className="kk-section">
      <div className="text-center">
        <Eyebrow>Services &amp; pricing</Eyebrow>
        <Heading>Book</Heading>
        <p className="kk-sub mx-auto mt-4 text-sm sm:text-base">
          Every service shows its price and time up front. Tap a card to pick it — then send your
          booking with the form below.
        </p>
      </div>

      <div className="mt-12 space-y-14">
        {SERVICES.map((group) => (
          <div key={group.id}>
            <div className="mb-5 flex items-baseline justify-between gap-4">
              <h3 className="kk-title text-2xl sm:text-3xl">{group.title}</h3>
              <span className="kk-eyebrow">{group.caption}</span>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((s) => {
                const active = service.hero === s.hero;
                return (
                  <button
                    key={s.hero}
                    type="button"
                    onClick={() => setService(s)}
                    aria-pressed={active}
                    className={[
                      "kk-panel flex w-full cursor-pointer flex-col overflow-hidden text-left transition-transform",
                      active ? "kk-panel--red -translate-y-1" : "hover:-translate-y-1",
                    ].join(" ")}
                  >
                    <div className="relative h-40 w-full overflow-hidden">
                      <Image
                        src={s.image.src}
                        alt={s.image.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--color-accent-2)]">
                        {s.name}
                      </p>
                      <h4 className="kk-title mt-2 text-2xl">{s.hero}</h4>
                      <p className="mt-2 flex-1 text-sm text-[var(--muted-foreground)]">{s.blurb}</p>
                      <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                        <span className="font-heading text-xl tracking-wide">
                          {money(s.price, s.from, s.to)}
                        </span>
                        <span className="font-mono text-xs text-[var(--muted-foreground)]">
                          {s.minutes} min
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="kk-panel mx-auto mt-12 max-w-3xl p-5">
        <Eyebrow>Sidekick add-ons</Eyebrow>
        <ul className="mt-3 flex flex-wrap justify-center gap-2">
          {ADD_ONS.map((a) => {
            const on = addOns.includes(a.name);
            return (
              <li key={a.name}>
                <button
                  type="button"
                  onClick={() => toggleAddOn(a.name)}
                  aria-pressed={on}
                  className={[
                    "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-[var(--muted-foreground)] hover:border-primary hover:text-foreground",
                  ].join(" ")}
                >
                  {a.name} · <span className="font-heading tracking-wide">R{a.price}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-center text-xs text-[var(--muted-foreground)]">
          Tap to add — they stack onto your booking.
        </p>
      </div>

      {/* Booking form — below the menu */}
      <form onSubmit={submit} className="kk-panel kk-panel--gold mx-auto mt-12 max-w-4xl p-6">
        <Eyebrow>Book your slot</Eyebrow>
        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
              Your pick
            </p>
            <div className="mt-2 flex items-baseline justify-between gap-4">
              <span className="kk-title text-2xl">{service.hero}</span>
              <span className="font-heading text-2xl text-primary">{money(total, service.from, totalTo)}</span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              {service.name} · {service.minutes} min
            </p>
            <ul className="mt-3 space-y-1 text-xs text-[var(--muted-foreground)]">
              <li className="flex justify-between gap-3">
                <span>{service.hero}</span>
                <span className="tabular-nums">{money(service.price, service.from, service.to)}</span>
              </li>
              {chosenAddOns.map((a) => (
                <li key={a.name} className="flex justify-between gap-3">
                  <span>{a.name}</span>
                  <span className="tabular-nums">+{money(a.price)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-[var(--muted-foreground)]">{service.blurb}</p>
          </div>

          <div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="kk-eyebrow">Your name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Clark Kent"
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="kk-eyebrow">Phone number</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  placeholder="082 123 4567"
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="kk-eyebrow">Email (optional)</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="clark@dailyplanet.com"
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="kk-eyebrow">Preferred date</span>
                <MeyDatePicker
                  element="style"
                  value={date}
                  onChange={setDate}
                  min={todayISO}
                  label="Preferred date"
                  placeholder="Pick a date"
                  className="mt-0.5"
                />
              </div>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="kk-eyebrow">Anything else? (optional)</span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Fade on the sides, keep the top long…"
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <MeyButton
                element="style"
                type="submit"
                size="lg"
                disabled={status === "sending"}
                className="font-bold uppercase tracking-[0.1em] disabled:opacity-60"
              >
                {status === "sending" ? "Sending…" : "Send booking request"}
              </MeyButton>
              <span className="text-xs text-[var(--muted-foreground)]">
                We&apos;ll confirm your slot by phone.
              </span>
            </div>

            {status === "sent" && (
              <p className="mt-3 text-sm text-[var(--kk-gold)]">
                Booking sent — we&apos;ll confirm your slot shortly.
              </p>
            )}
            {status === "error" && error && (
              <p className="mt-3 text-sm text-[var(--destructive)]">{error}</p>
            )}
          </div>
        </div>
      </form>

      <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
        {PHOTO_CREDIT}
      </p>
    </section>
  );
}

/* ------------------------------------------------- stylist + the chair */

export function Stylist() {
  return (
    <section id="stylist" className="kk-section">
      <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative mx-auto w-[300px] max-w-[78vw] sm:w-[360px]">
          <div className="kk-panel overflow-hidden">
            <div className="relative aspect-[4/5]">
              <Image
                src={STYLIST_PORTRAIT.src}
                alt={STYLIST_PORTRAIT.alt}
                fill
                sizes="360px"
                className="object-cover"
              />
            </div>
          </div>
          <div className="absolute -bottom-6 -right-5 w-20 rounded-full border-[3px] border-[var(--kk-ink)] bg-[var(--background)] p-1.5">
            <KlipperEye fluid glow={false} />
          </div>
        </div>

        <div>
          <MeyCard element="style" className="kk-panel">
            <Eyebrow>The chair</Eyebrow>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="kk-eyebrow">Base</dt>
                <dd className="text-foreground">{CONTACT.base}</dd>
              </div>
              <div>
                <dt className="kk-eyebrow">Hours</dt>
                <dd className="text-foreground">{CONTACT.hours}</dd>
              </div>
              <div>
                <dt className="kk-eyebrow">Email</dt>
                <dd className="text-foreground">{CONTACT.email}</dd>
              </div>
            </dl>
          </MeyCard>

          <div className="mt-10">
            <Eyebrow>The hero</Eyebrow>
            <Heading>
              Meet <KlipperWordmark />
            </Heading>
            <p className="kk-sub mt-5 text-sm sm:text-base">
              Fifteen years behind the chair and a lifelong obsession with the perfect fade.{" "}
              <KlipperWordmark /> treats every cut like a costume change: sharp lines, honest advice,
              and a finish that looks like it walked off a comic page.
            </p>
            <p className="kk-sub mt-4 text-sm sm:text-base">
              Specialties: razor skin fades, scissor work, beard sculpting, hot-towel shaves, colour
              and event / costume styling. All ages, all textures, no judgement.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <MeyButton element="style" href="#services" className="font-bold uppercase tracking-[0.1em]">
                Book a slot
              </MeyButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- reviews */

export function Reviews() {
  return (
    <section id="reviews" className="kk-section">
      <div className="text-center">
        <Eyebrow>Word on the street</Eyebrow>
        <Heading>Reviews</Heading>
      </div>
      <div className="mt-12 grid gap-5 sm:grid-cols-3">
        {REVIEWS.map((r) => (
          <blockquote key={r.name} className="kk-panel flex flex-col p-6">
            <p className="text-base leading-relaxed text-foreground">“{r.quote}”</p>
            <footer className="mt-5 border-t border-border pt-4">
              <span className="block font-heading tracking-wide">{r.name}</span>
              <span className="kk-eyebrow">{r.area}</span>
            </footer>
          </blockquote>
        ))}
      </div>
      <p className="mt-6 text-center text-xs text-[var(--muted-foreground)]">
        Reviews shown are illustrative. Live Google reviews embed once the profile is linked.
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ faq */

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="kk-section">
      <div className="text-center">
        <Eyebrow>Before you ask</Eyebrow>
        <Heading>FAQ</Heading>
      </div>
      <div className="mx-auto mt-10 max-w-3xl space-y-3">
        {FAQS.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q} className="kk-panel overflow-hidden">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left"
              >
                <span className="font-heading text-lg tracking-wide">{f.q}</span>
                <span aria-hidden className="text-2xl leading-none text-primary">
                  {isOpen ? "−" : "+"}
                </span>
              </button>
              {isOpen && (
                <p className="border-t border-border px-5 py-4 text-sm text-[var(--muted-foreground)]">{f.a}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
