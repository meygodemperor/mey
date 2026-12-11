"use client";

/**
 * Explore — country facts from the live REST Countries dataset
 * (jsDelivr-hosted keyless mirror; the v3.1 REST endpoints answer
 * deprecated and v5 demands a key) plus Wikimedia Commons photographs
 * of the country. Deep-linkable: ?country=ZA pre-selects a country.
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeyTag } from "@meymatrix/ui";
import { fetchCountries, fetchPhotos, type CommonsPhoto, type CountryInfo } from "@/lib/places";
import { formatFix } from "@/lib/format";

const eyebrowCls = "font-mono text-[0.7rem] font-bold tracking-[0.22em] uppercase";

function ExploreInner() {
  const params = useSearchParams();
  const [countries, setCountries] = useState<CountryInfo[] | null>(null);
  const [down, setDown] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CountryInfo | null>(null);
  const [photos, setPhotos] = useState<CommonsPhoto[] | null>(null);
  const [photosDown, setPhotosDown] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchCountries(ctrl.signal)
      .then((rows) => {
        setCountries(rows);
        const wanted = params.get("country")?.toUpperCase();
        if (wanted) {
          const hit = rows.find((c) => c.cca2 === wanted || c.cca3 === wanted || c.name.toUpperCase() === wanted);
          if (hit) setSelected(hit);
        }
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setDown(true);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selected) {
      setPhotos(null);
      return;
    }
    const ctrl = new AbortController();
    setPhotos(null);
    setPhotosDown(false);
    fetchPhotos(`${selected.name} landscape`, 8, ctrl.signal)
      .then(setPhotos)
      .catch(() => {
        if (!ctrl.signal.aborted) setPhotosDown(true);
      });
    return () => ctrl.abort();
  }, [selected]);

  const matches = useMemo(() => {
    if (!countries) return [];
    const q = query.trim().toLowerCase();
    if (!q) return countries.slice(0, 24);
    return countries
      .filter((c) => c.name.toLowerCase().includes(q) || c.cca2.toLowerCase() === q || c.capitals.some((cap) => cap.toLowerCase().includes(q)))
      .slice(0, 24);
  }, [countries, query]);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-10 pb-20">
      <header>
        <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
          180° · Countries
        </p>
        <h1 className="font-heading m-0 mt-1 text-4xl font-semibold sm:text-5xl">Explore the sheet</h1>
        <p className="m-0 mt-2 max-w-2xl" style={{ color: "var(--mey-text-muted)" }}>
          Capital, currency, tongues and flag for any country on Earth, with the
          Commons photographs to match. Facts stream from the REST Countries
          dataset (keyless CDN mirror — the old API is deprecated, the new one
          wants a key).
        </p>
      </header>

      {down ? (
        <MeyCard className="p-6">
          <p className="m-0 font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            Country facts unavailable — the dataset is off the chart for now. Try again shortly.
          </p>
        </MeyCard>
      ) : (
        <>
          <div className="grid max-w-xl gap-2">
            <MeyLabel htmlFor="country-search">Search countries</MeyLabel>
            <MeyInput
              id="country-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Country, code or capital — try “Namibia” or “ZA”"
              autoComplete="off"
            />
            <p className="m-0 font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
              {countries ? `LIVE VIA REST COUNTRIES DATASET · ${countries.length} COUNTRIES` : "CHARTING COUNTRIES…"}
            </p>
          </div>

          {countries && matches.length === 0 && (
            <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No country matches “{query.trim()}” — check the spelling or the ISO code.
            </p>
          )}

          <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-4">
            {countries === null &&
              [0, 1, 2, 3].map((i) => (
                <li key={i} className="aspect-[4/3] animate-pulse border" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)" }} aria-hidden="true" />
              ))}
            {matches.map((c) => {
              const active = selected?.cca2 === c.cca2;
              return (
                <li key={c.cca2}>
                  <button
                    type="button"
                    onClick={() => setSelected(c)}
                    aria-pressed={active}
                    className="grid w-full gap-2 border p-3 text-left transition"
                    style={{
                      borderColor: active ? "var(--mey-accent)" : "var(--mey-line)",
                      background: "var(--mey-surface)",
                      color: "var(--mey-text)",
                      borderRadius: 2,
                    }}
                  >
                    {c.flagPng && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.flagPng} alt={`Flag of ${c.name}`} loading="lazy" className="block h-12 w-auto max-w-full border object-cover" style={{ borderColor: "var(--mey-line)" }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate font-heading font-semibold">{c.name}</span>
                      <span className="block truncate font-mono text-[0.65rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
                        {c.cca2} · {formatFix(c.lat, c.lng)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {selected && (
            <section className="grid gap-6" aria-label={`Country facts for ${selected.name}`}>
              <MeyCard className="grid gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
                      {selected.cca3} · {selected.region}
                      {selected.subregion ? ` · ${selected.subregion}` : ""}
                    </p>
                    <h2 className="font-heading m-0 mt-1 text-3xl font-semibold">{selected.name}</h2>
                    <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>{selected.official}</p>
                  </div>
                  {selected.flagSvg && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selected.flagSvg} alt={`Flag of ${selected.name}`} className="h-16 w-auto border object-contain" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)" }} />
                  )}
                </div>
                <dl className="m-0 grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <Fact term="Capital" value={selected.capitals.join(", ") || "—"} />
                  <Fact
                    term="Currency"
                    value={selected.currencies.map((c) => `${c.code} — ${c.name}${c.symbol ? ` (${c.symbol})` : ""}`).join("; ") || "—"}
                  />
                  <Fact term="Languages" value={selected.languages.join(", ") || "—"} />
                  <Fact term="Timezones" value={selected.timezones.join(", ") || "—"} />
                </dl>
                <div className="flex flex-wrap gap-2">
                  <MeyTag>{selected.cca2}</MeyTag>
                  <span className="font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
                    CENTRE {formatFix(selected.lat, selected.lng)}
                    {selected.population > 0 ? ` · POP ${selected.population.toLocaleString("en-ZA")}` : ""}
                  </span>
                  <MeyButton size="sm" variant="outline" href="/trips">Chart a trip there</MeyButton>
                </div>
              </MeyCard>

              <div className="grid gap-3">
                <h3 className="font-heading m-0 text-xl font-semibold">From Wikimedia Commons</h3>
                {photosDown ? (
                  <p className="m-0 border px-3 py-2 font-mono text-[0.68rem] tracking-wide" style={{ borderColor: "var(--mey-line)", color: "var(--mey-text-muted)" }}>
                    PHOTOS UNAVAILABLE — WIKIMEDIA COMMONS IS OFF THE CHART FOR NOW
                  </p>
                ) : photos === null ? (
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Loading photographs">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="aspect-[4/3] animate-pulse border" style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface-muted)" }} aria-hidden="true" />
                    ))}
                  </div>
                ) : photos.length === 0 ? (
                  <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>No Commons plates filed under this country yet.</p>
                ) : (
                  <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 lg:grid-cols-4">
                    {photos.map((p) => (
                      <li key={p.thumbUrl}>
                        <a href={p.pageUrl || undefined} target="_blank" rel="noreferrer" className="block border" style={{ borderColor: "var(--mey-line-strong)" }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.thumbUrl} alt={p.title} loading="lazy" className="block aspect-[4/3] w-full object-cover" />
                          <span className="block truncate px-2.5 py-1.5 font-mono text-[0.62rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
                            {p.title.toUpperCase()}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="grid gap-1 border-t pt-2" style={{ borderColor: "var(--mey-line)" }}>
      <dt className="font-mono text-[0.65rem] font-bold tracking-[0.18em] uppercase" style={{ color: "var(--mey-accent)" }}>{term}</dt>
      <dd className="m-0 text-sm font-semibold">{value}</dd>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-6xl px-6 py-16 font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>Unrolling the sheet…</div>}>
      <ExploreInner />
    </Suspense>
  );
}
