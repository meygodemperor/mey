/**
 * Live place data — keyless public APIs, checked against their real
 * response shapes before wiring (Dec 2026):
 *
 * - Nominatim (OpenStreetMap): place search. `format=jsonv2&addressdetails=1`
 *   returns lat/lon as STRINGS plus address{country, country_code}.
 * - Open-Meteo: current + 4-day forecast per pin. WMO weather codes.
 * - Wikimedia Commons: `generator=search` over File namespace (6) with
 *   imageinfo thumburls — the wiki photos of each place.
 * - REST Countries: the v3.1 REST endpoints are DEPRECATED (they answer
 *   `{success:false, code:"countries.version_deprecated"}`) and v5 wants
 *   an API key (401 `general.auth_key_missing`). What IS keyless and live
 *   is the same dataset served from the REST Countries repo via jsDelivr:
 *   `countriesV3.1.json` (250 countries, capital/currencies/languages/
 *   flags/latlng/timezones). Fetched once per session, cached in memory;
 *   the CDN sends a 7-day cache header.
 * - Frankfurter: `https://api.frankfurter.dev/v1/latest?base=…&symbols=…`
 *   returns {amount, base, date, rates{…}}. (The v2 path 404s; v1 is live.)
 *
 * Every fetcher throws on failure; callers catch and render a graceful
 * "unavailable" plate — a dead API never takes the page down.
 */

export interface PlaceResult {
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  country: string;
  countryCode: string;
  kind: string;
}

interface NominatimHit {
  name?: string;
  display_name?: string;
  lat?: string;
  lon?: string;
  type?: string;
  addresstype?: string;
  address?: { country?: string; country_code?: string };
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceResult[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const url =
    "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=" +
    encodeURIComponent(q);
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  const rows = (await res.json()) as NominatimHit[];
  return rows
    .map((r) => ({
      name: r.name || (r.display_name ?? "").split(",")[0] || q,
      displayName: r.display_name ?? "",
      lat: Number(r.lat),
      lng: Number(r.lon),
      country: r.address?.country ?? "",
      countryCode: (r.address?.country_code ?? "").toUpperCase(),
      kind: r.addresstype ?? r.type ?? "place",
    }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
}

/* ------------------------------------------------------------------ */

export interface WeatherDay {
  date: string;
  code: number;
  label: string;
  hi: number;
  lo: number;
  rainMm: number;
  windMax: number;
}

export interface WeatherNow {
  tempC: number;
  humidity: number;
  code: number;
  label: string;
  windKmh: number;
  timezone: string;
  days: WeatherDay[];
}

export function weatherLabel(code: number): string {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code >= 85 && code <= 86) return "Snow showers";
  if (code >= 95) return "Thunderstorm";
  return "Fair";
}

interface OpenMeteoResponse {
  timezone?: string;
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_sum?: number[];
    wind_speed_10m_max?: number[];
  };
}

export async function fetchWeather(lat: number, lng: number, signal?: AbortSignal): Promise<WeatherNow> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m" +
    "&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,wind_speed_10m_max" +
    "&forecast_days=4&timezone=auto";
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  const d = (await res.json()) as OpenMeteoResponse;
  const cur = d.current ?? {};
  const daily = d.daily ?? {};
  const days: WeatherDay[] = (daily.time ?? []).map((date, i) => ({
    date,
    code: daily.weather_code?.[i] ?? 0,
    label: weatherLabel(daily.weather_code?.[i] ?? 0),
    hi: daily.temperature_2m_max?.[i] ?? 0,
    lo: daily.temperature_2m_min?.[i] ?? 0,
    rainMm: daily.precipitation_sum?.[i] ?? 0,
    windMax: daily.wind_speed_10m_max?.[i] ?? 0,
  }));
  return {
    tempC: cur.temperature_2m ?? 0,
    humidity: cur.relative_humidity_2m ?? 0,
    code: cur.weather_code ?? 0,
    label: weatherLabel(cur.weather_code ?? 0),
    windKmh: cur.wind_speed_10m ?? 0,
    timezone: d.timezone ?? "",
    days,
  };
}

/* ------------------------------------------------------------------ */

export interface CommonsPhoto {
  title: string;
  thumbUrl: string;
  pageUrl: string;
  width: number;
  height: number;
}

interface CommonsResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        index?: number;
        imageinfo?: Array<{
          thumburl?: string;
          descriptionurl?: string;
          thumbwidth?: number;
          thumbheight?: number;
        }>;
      }
    >;
  };
}

export async function fetchPhotos(query: string, limit = 6, signal?: AbortSignal): Promise<CommonsPhoto[]> {
  const q = query.trim();
  if (!q) return [];
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&generator=search" +
    `&gsrsearch=${encodeURIComponent(q)}&gsrlimit=${limit}&gsrnamespace=6` +
    "&prop=imageinfo&iiprop=url|size&iiurlwidth=900&format=json&origin=*";
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Wikimedia Commons ${res.status}`);
  const d = (await res.json()) as CommonsResponse;
  const pages = Object.values(d.query?.pages ?? {});
  return pages
    .sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
    .flatMap((p) => {
      const ii = p.imageinfo?.[0];
      if (!ii?.thumburl) return [];
      return [
        {
          title: (p.title ?? "").replace(/^File:/, ""),
          thumbUrl: ii.thumburl,
          pageUrl: ii.descriptionurl ?? "",
          width: ii.thumbwidth ?? 0,
          height: ii.thumbheight ?? 0,
        },
      ];
    });
}

/* ------------------------------------------------------------------ */

export interface CountryInfo {
  name: string;
  official: string;
  cca2: string;
  cca3: string;
  capitals: string[];
  region: string;
  subregion: string;
  currencies: Array<{ code: string; name: string; symbol: string }>;
  languages: string[];
  flagPng: string;
  flagSvg: string;
  lat: number;
  lng: number;
  timezones: string[];
  population: number;
}

interface CountryDatasetRow {
  name?: { common?: string; official?: string };
  cca2?: string;
  cca3?: string;
  capital?: string[];
  region?: string;
  subregion?: string;
  currencies?: Record<string, { name?: string; symbol?: string }>;
  languages?: Record<string, string>;
  flags?: { png?: string; svg?: string };
  latlng?: [number, number];
  timezones?: string[];
  population?: number;
}

const COUNTRIES_URL =
  "https://cdn.jsdelivr.net/gh/restcountries/restcountries@master/src/main/resources/countriesV3.1.json";

let countriesCache: Promise<CountryInfo[]> | null = null;

export function fetchCountries(signal?: AbortSignal): Promise<CountryInfo[]> {
  if (!countriesCache) {
    countriesCache = (async () => {
      const res = await fetch(COUNTRIES_URL, { signal });
      if (!res.ok) throw new Error(`REST Countries dataset ${res.status}`);
      const rows = (await res.json()) as CountryDatasetRow[];
      return rows
        .map((r) => ({
          name: r.name?.common ?? "",
          official: r.name?.official ?? "",
          cca2: r.cca2 ?? "",
          cca3: r.cca3 ?? "",
          capitals: r.capital ?? [],
          region: r.region ?? "",
          subregion: r.subregion ?? "",
          currencies: Object.entries(r.currencies ?? {}).map(([code, c]) => ({
            code,
            name: c.name ?? code,
            symbol: c.symbol ?? "",
          })),
          languages: Object.values(r.languages ?? {}),
          flagPng: r.flags?.png ?? "",
          flagSvg: r.flags?.svg ?? "",
          lat: r.latlng?.[0] ?? 0,
          lng: r.latlng?.[1] ?? 0,
          timezones: r.timezones ?? [],
          population: r.population ?? 0,
        }))
        .filter((c) => c.cca2)
        .sort((a, b) => a.name.localeCompare(b.name));
    })().catch((err) => {
      countriesCache = null;
      throw err;
    });
  }
  return countriesCache;
}

/* ------------------------------------------------------------------ */

export interface FxRates {
  base: string;
  date: string;
  /** Units of target currency per 1 unit of base. */
  rates: Record<string, number>;
}

export async function fetchRates(base: string, symbols: string[], signal?: AbortSignal): Promise<FxRates> {
  const url = `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(base)}&symbols=${symbols.join(",")}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Frankfurter ${res.status}`);
  const d = (await res.json()) as { base?: string; date?: string; rates?: Record<string, number> };
  return { base: d.base ?? base, date: d.date ?? "", rates: d.rates ?? {} };
}
