import { useCallback, useEffect, useRef, useState } from "react";
import { apiUrl, istDateKey, type AsrSchool, type PrayerLocation, type Timings } from "@/lib/prayer";

type Entry = { timings: Timings; fetchedAt: number; resolvedCoordinates?: { lat: number; lng: number } };
type State = {
  today?: Timings | undefined; tomorrowFajr?: string | undefined; dateKey: string;
  fetchedAt?: number | undefined; fromCache: boolean; loading: boolean; error?: string | undefined;
  locationKey?: string;
  resolvedCoordinates?: { lat: number; lng: number };
};

const cacheKey = (id: string, date: string, method: number, school: AsrSchool) => `kpt:v3:${id}:${date}:m${method}:asr${school}`;

/**
 * Resolve manually selected Indian locations to actual coordinates before
 * calculating prayer times. AlAdhan's timingsByAddress geocoder sometimes
 * resolves a small Indian town to another country or fails altogether.
 * Never silently substitute district centre coordinates for a requested town.
 */
const geocodeCache = new Map<string, { lat: number; lng: number }>();
const normalisePlace = (value: string) => value.toLocaleLowerCase("en").replace(/[^a-z0-9]/g, "");
const insideIndia = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) &&
  lat >= 6 && lat <= 39 && lng >= 68 && lng <= 98;

async function resolveIndianAddress(address: string): Promise<{ lat: number; lng: number }> {
  const cacheKey = address.trim().toLocaleLowerCase("en");
  const saved = geocodeCache.get(cacheKey);
  if (saved) return saved;

  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  const town = parts[0] ?? "";
  const state = parts.length >= 3 ? parts[parts.length - 2] ?? "" : "";
  const searches = [address, [town, state, "India"].filter(Boolean).join(", ")];
  // Search is country-restricted; do not trust a result unless its state matches.
  for (const query of [...new Set(searches)]) {
    const params = new URLSearchParams({
      q: query, format: "jsonv2", addressdetails: "1", limit: "10", countrycodes: "in",
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Location search is temporarily unavailable. Please retry.");
    const results: unknown = await response.json();
    if (!Array.isArray(results)) continue;
    const chosen = results.find((item: any) => {
      const lat = Number(item?.lat), lng = Number(item?.lon);
      const resultState = String(item?.address?.state ?? item?.address?.union_territory ?? "");
      const resultCountry = String(item?.address?.country_code ?? "").toLowerCase();
      return resultCountry === "in" && insideIndia(lat, lng) &&
        (!state || normalisePlace(resultState) === normalisePlace(state));
    });
    if (chosen) {
      const point = { lat: Number(chosen.lat), lng: Number(chosen.lon) };
      geocodeCache.set(cacheKey, point);
      return point;
    }
  }
  throw new Error("Could not verify this town in the selected Indian state. Check the spelling or try a nearby town.");
}

async function fetchDay(d: PrayerLocation, date: string, method: number, school: AsrSchool): Promise<Entry> {
  const resolved = d.address ? await resolveIndianAddress(d.address) : undefined;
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
  return { timings, fetchedAt: Date.now(), ...(resolvedCoordinates ? { resolvedCoordinates } : {}) };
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
