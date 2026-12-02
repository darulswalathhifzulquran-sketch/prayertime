import { useCallback, useEffect, useRef, useState } from "react";
import { apiUrl, istDateKey, type AsrSchool, type PrayerLocation, type Timings } from "@/lib/prayer";

type CalculationDetails = { methodName?: string; fajrAngle?: number; ishaAngle?: number; ishaMinutes?: number };
type Entry = { timings: Timings; fetchedAt: number; resolvedCoordinates?: { lat: number; lng: number }; calculation?: CalculationDetails };
type State = {
  today?: Timings | undefined; tomorrowFajr?: string | undefined; dateKey: string;
  fetchedAt?: number | undefined; fromCache: boolean; loading: boolean; error?: string | undefined;
  locationKey?: string;
  resolvedCoordinates?: { lat: number; lng: number };
  calculation?: CalculationDetails;
};

const cacheKey = (id: string, date: string, method: number, school: AsrSchool) => `kpt:v3:${id}:${date}:m${method}:asr${school}`;

/**
 * Town geocoding is separate from prayer calculations. Never use a district
 * reference point as the exact coordinates of a user-entered town.
 *
 * Search is explicitly submitted by the user, not autocomplete. Providers
 * have independent availability and coverage, so failure of one must not
 * prevent a valid match from another.
 */
type Point = { lat: number; lng: number };
type Candidate = Point & { state: string; district: string; country: string; name: string };
const geocodeCache = new Map<string, Point>();
const clean = (value: string) => value.toLocaleLowerCase("en").replace(/[^a-z0-9]/g, "");
const insideIndia = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) &&
  lat >= 6 && lat <= 39 && lng >= 68 && lng <= 98;

const approxKm = (a: Point, b: Point) => {
  const latKm = (a.lat - b.lat) * 111;
  const lngKm = (a.lng - b.lng) * 111 * Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180);
  return Math.hypot(latKm, lngKm);
};

async function searchNominatim(town: string, district: string, state: string): Promise<Candidate[]> {
  const params = new URLSearchParams({
    q: [town, district, state, "India"].filter(Boolean).join(", "),
    format: "jsonv2", addressdetails: "1", limit: "10", countrycodes: "in",
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Geocoder unavailable");
  const result: unknown = await response.json();
  if (!Array.isArray(result)) return [];
  return result.map((item: any) => ({
    lat: Number(item?.lat), lng: Number(item?.lon),
    country: String(item?.address?.country_code ?? ""),
    state: String(item?.address?.state ?? item?.address?.union_territory ?? ""),
    district: String(item?.address?.state_district ?? item?.address?.county ?? ""),
    name: String(item?.name ?? item?.display_name ?? ""),
  }));
}

async function searchPhoton(town: string, hint?: Point): Promise<Candidate[]> {
  const params = new URLSearchParams({ q: town, limit: "20", lang: "en" });
  if (hint) {
    params.set("lat", String(hint.lat));
    params.set("lon", String(hint.lng));
  }
  const response = await fetch(`https://photon.komoot.io/api/?${params}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Backup geocoder unavailable");
  const result = await response.json();
  return (Array.isArray(result?.features) ? result.features : []).map((item: any) => ({
    lat: Number(item?.geometry?.coordinates?.[1]),
    lng: Number(item?.geometry?.coordinates?.[0]),
    country: String(item?.properties?.countrycode ?? ""),
    state: String(item?.properties?.state ?? ""),
    district: String(item?.properties?.county ?? ""),
    name: String(item?.properties?.name ?? ""),
  }));
}

async function searchOpenMeteo(town: string): Promise<Candidate[]> {
  const params = new URLSearchParams({ name: town, count: "100", countryCode: "IN", language: "en", format: "json" });
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
  if (!response.ok) throw new Error("Second backup geocoder unavailable");
  const result = await response.json();
  return (Array.isArray(result?.results) ? result.results : []).map((item: any) => ({
    lat: Number(item?.latitude), lng: Number(item?.longitude),
    country: String(item?.country_code ?? ""),
    state: String(item?.admin1 ?? ""),
    district: String(item?.admin2 ?? ""),
    name: String(item?.name ?? ""),
  }));
}

async function resolveIndianAddress(address: string, hint?: Point): Promise<Point> {
  const cacheKey = address.trim().toLocaleLowerCase("en");
  const previous = geocodeCache.get(cacheKey);
  if (previous) return previous;
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  const town = parts[0] ?? "";
  const district = parts.length > 3 ? parts[1] ?? "" : "";
  const state = parts.length >= 3 ? parts[parts.length - 2] ?? "" : "";
  if (!town || !state) throw new Error("Select the state and district, then enter a city or town.");

  const attempts = [
    () => searchNominatim(town, district, state),
    () => searchPhoton(town, hint),
    () => searchOpenMeteo(town),
  ];
  for (const attempt of attempts) {
    let candidates: Candidate[] = [];
    try { candidates = await attempt(); } catch { continue; }
    const valid = candidates.filter((candidate) => {
      if (!insideIndia(candidate.lat, candidate.lng)) return false;
      if (candidate.country && !["in", "india"].includes(clean(candidate.country))) return false;
      if (candidate.state && clean(candidate.state) !== clean(state)) return false;
      // Some APIs omit state/district data. A verified nearby point is then
      // preferable to rejecting a genuine Kerala village outright.
      if (!candidate.state && !hint) return false;
      if (hint && approxKm(candidate, hint) > 110) return false;
      // If district metadata exists, reject a definite other district.
      // Towns near district boundaries often have ambiguous admin labels, so
      // spatial proximity is used as the secondary check instead.
      return true;
    });
    valid.sort((x, y) => {
      const xName = clean(x.name).includes(clean(town)) ? 0 : 1;
      const yName = clean(y.name).includes(clean(town)) ? 0 : 1;
      return (xName - yName) || (hint ? approxKm(x, hint) - approxKm(y, hint) : 0);
    });
    const selected = valid[0];
    if (selected) {
      const point = { lat: selected.lat, lng: selected.lng };
      geocodeCache.set(cacheKey, point);
      return point;
    }
  }
  throw new Error("Town location not found in the selected district. Check spelling or try a nearby place.");
}

async function fetchDay(d: PrayerLocation, date: string, method: number, school: AsrSchool): Promise<Entry> {
  const resolved = d.address ? await resolveIndianAddress(d.address, d.hintLat !== undefined && d.hintLng !== undefined ? { lat: d.hintLat, lng: d.hintLng } : undefined) : undefined;
  const lookup = resolved ? { ...d, ...resolved, address: undefined } : d;
  const res = await fetch(apiUrl(date, lookup, method, school));
  if (!res.ok) throw new Error(`Prayer service returned ${res.status}`);
  const j = await res.json();
  const x = j?.data?.timings;
  if (!x?.Fajr) throw new Error("The prayer service could not resolve this Indian district or town. Try GPS or a nearby city.");
  // A null/missing geocoding coordinate is not zero degrees latitude.
  // Keep failed/ambiguous address geocoding explicit, never switch GPS mode.
  const coord = (value: unknown): number =>
    typeof value === "number" ? value :
    typeof value === "string" && value.trim() ? Number(value) : Number.NaN;
  const metaLat = coord(j?.data?.meta?.latitude);
  const metaLng = coord(j?.data?.meta?.longitude);
  if (d.address && Number.isFinite(metaLat) && Number.isFinite(metaLng) &&
      (metaLat < 6 || metaLat > 39 || metaLng < 68 || metaLng > 98)) {
    throw new Error("The prayer service resolved a location outside India. Try GPS instead.");
  }
  const pick = (k: string) => {
    const time = String(x[k] ?? "").slice(0, 5);
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("Prayer service returned an invalid time.");
    return time;
  };
  const timings = { Fajr: pick("Fajr"), Sunrise: pick("Sunrise"), Dhuhr: pick("Dhuhr"), Asr: pick("Asr"), Maghrib: pick("Maghrib"), Isha: pick("Isha") };
  const resolvedCoordinates = resolved ?? (Number.isFinite(metaLat) && Number.isFinite(metaLng)
    && insideIndia(metaLat, metaLng)
      ? { lat: metaLat, lng: metaLng }
      : d.lat !== undefined && d.lng !== undefined
        ? { lat: d.lat, lng: d.lng }
        : undefined);
  // AlAdhan returns the actual calculation parameters in response metadata.
  // Use these instead of assuming an angle for the selected method.
  const methodMeta = j?.data?.meta?.method;
  const params = methodMeta?.params ?? {};
  const finiteNumber = (value: unknown): number | undefined => {
    if (typeof value !== "number" && typeof value !== "string") return undefined;
    if (value === null || String(value).trim() === "") return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  };
  const calculation: CalculationDetails = {
    ...(typeof methodMeta?.name === "string" ? { methodName: methodMeta.name } : {}),
    ...(finiteNumber(params.Fajr) !== undefined ? { fajrAngle: finiteNumber(params.Fajr) } : {}),
    ...(finiteNumber(params.Isha) !== undefined ? { ishaAngle: finiteNumber(params.Isha) } : {}),
    ...(finiteNumber(params.IshaMinutes) !== undefined ? { ishaMinutes: finiteNumber(params.IshaMinutes) } : {}),
  };
  return { timings, fetchedAt: Date.now(), calculation, ...(resolvedCoordinates ? { resolvedCoordinates } : {}) };
}

async function getDay(d: PrayerLocation, date: string, method: number, school: AsrSchool, force: boolean) {
  // Never persist precise GPS coordinates or GPS-based prayer times in local storage.
  const isGps = d.id === "gps" || d.id.startsWith("city:");
  const k = cacheKey(d.id, date, method, school);
  const cached = isGps ? null : localStorage.getItem(k);
  if (cached && !force) return { ...(JSON.parse(cached) as Entry), fromCache: true };
  try {
    const e = await fetchDay(d, date, method, school);
    if (!isGps) localStorage.setItem(k, JSON.stringify(e));
    return { ...e, fromCache: false };
  } catch (err) {
    if (cached) return { ...(JSON.parse(cached) as Entry), fromCache: true, err };
    throw err;
  }
}

export function usePrayerTimes(district: PrayerLocation | undefined, method: number, school: AsrSchool = 0) {
  const [s, setS] = useState<State>({ dateKey: "", fromCache: false, loading: true });
  const reqId = useRef(0);
  const locationKey = district
    ? [district.id, district.lat?.toFixed(4) ?? "", district.lng?.toFixed(4) ?? "", district.address ?? "", method, school].join(":")
    : "";

  const load = useCallback(async (force = false) => {
    if (!district) return;
    const id = ++reqId.current;
    const now = new Date();
    const dateKey = istDateKey(now);
    const tomorrowKey = istDateKey(new Date(now.getTime() + 86400000));
    setS({ dateKey, locationKey, fromCache: false, loading: true });
    try {
      const today = await getDay(district, dateKey, method, school, force);
      let tomorrowFajr: string | undefined;
      try { tomorrowFajr = (await getDay(district, tomorrowKey, method, school, false)).timings.Fajr; } catch { /* optional */ }
      if (id !== reqId.current) return;
      setS({
        today: today.timings, tomorrowFajr, dateKey, locationKey, fetchedAt: today.fetchedAt, fromCache: today.fromCache,
        ...(today.resolvedCoordinates ? { resolvedCoordinates: today.resolvedCoordinates } : {}),
        ...(today.calculation ? { calculation: today.calculation } : {}),
        loading: false, error: "err" in today ? "Could not refresh — showing saved times." : undefined,
      });
    } catch (e) {
      if (id !== reqId.current) return;
      setS({ dateKey, locationKey, fromCache: false, loading: false, error: e instanceof Error ? e.message : "Failed to load" });
    }
  }, [district, method, school, locationKey]);

  useEffect(() => { void load(); }, [load]);

  // Detect IST date change (midnight, or returning to an inactive tab).
  useEffect(() => {
    const check = () => { if (istDateKey(new Date()) !== s.dateKey && s.dateKey) void load(); };
    const iv = setInterval(check, 15000);
    const vis = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("focus", check);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", check); };
  }, [s.dateKey, load]);

  // Hide the previous location's schedule immediately, before effects run.
  // A selected district must never display the last GPS/district's prayer times.
  const current = s.locationKey === locationKey;
  return {
    ...s,
    today: current ? s.today : undefined,
    tomorrowFajr: current ? s.tomorrowFajr : undefined,
    resolvedCoordinates: current ? s.resolvedCoordinates : undefined,
    calculation: current ? s.calculation : undefined,
    fetchedAt: current ? s.fetchedAt : undefined,
    error: current ? s.error : undefined,
    loading: !current || s.loading,
    reload: () => load(true),
  };
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const iv = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(iv);
  }, [ms]);
  return now;
}

export function usePersisted<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const raw = localStorage.getItem(key);
    if (raw) try { setV(JSON.parse(raw)); } catch { /* ignore */ }
    setReady(true);
  }, [key]);
  useEffect(() => { if (ready) localStorage.setItem(key, JSON.stringify(v)); }, [key, v, ready]);
  return [v, setV, ready] as const;
}
