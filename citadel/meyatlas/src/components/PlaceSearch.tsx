"use client";

/**
 * PlaceSearch — live Nominatim lookup. Debounced 450ms (Nominatim's
 * usage policy asks for ≤1 req/s), results ruled as mono coordinate
 * lines. A dead API renders a graceful plate, never a broken page.
 */
import { useEffect, useRef, useState } from "react";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { searchPlaces, type PlaceResult } from "@/lib/places";
import { formatCoords } from "@/lib/format";

export default function PlaceSearch({
  id,
  label,
  onPick,
  placeholder = "Search a real place — town, harbour, mountain pass…",
}: {
  id: string;
  label: string;
  placeholder?: string;
  onPick: (place: PlaceResult) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults(null);
      setError("");
      setLoading(false);
      return;
    }
    setLoading(true);
    const mine = ++seq.current;
    const timer = setTimeout(() => {
      searchPlaces(q)
        .then((rows) => {
          if (seq.current !== mine) return;
          setResults(rows);
          setError("");
          setLoading(false);
        })
        .catch(() => {
          if (seq.current !== mine) return;
          setResults([]);
          setError("Place search is unavailable right now — the chart still works offline.");
          setLoading(false);
        });
    }, 450);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="grid gap-2">
      <MeyLabel htmlFor={id}>{label}</MeyLabel>
      <MeyInput
        id={id}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="m-0 font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-text-muted)" }}>
        {loading ? "TAKING A FIX…" : "LIVE VIA NOMINATIM · OPENSTREETMAP"}
      </p>
      {error && (
        <p role="status" className="m-0 border px-3 py-2 text-sm" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
          {error}
        </p>
      )}
      {results !== null && !error && results.length === 0 && query.trim().length >= 3 && !loading && (
        <p role="status" className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          No charted place matches “{query.trim()}” — try the town name alone.
        </p>
      )}
      {results !== null && results.length > 0 && (
        <ul className="m-0 grid list-none gap-0 border p-0" style={{ borderColor: "var(--mey-line-strong)" }}>
          {results.map((p, i) => (
            <li key={`${p.lat},${p.lng},${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2" style={{ borderTop: i ? "1px solid var(--mey-line)" : undefined }}>
              <span className="min-w-0 flex-[1_1_12rem]">
                <span className="block truncate text-sm font-semibold">{p.name}</span>
                <span className="block truncate text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  {p.displayName}
                </span>
              </span>
              <span className="font-mono text-[0.68rem] tracking-wide" style={{ color: "var(--mey-accent)" }}>
                {formatCoords(p.lat, p.lng)}
              </span>
              <MeyButton size="sm" onClick={() => onPick(p)}>
                Pin here
              </MeyButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
