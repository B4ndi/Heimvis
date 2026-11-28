// Entur (national journey planner for Norway, includes Ruter, Skyss, AtB, Vy …).
//
// Pure helpers: no Deno or Supabase imports, so the same file is unit-tested
// by Jest in the app (src/lib/__tests__/entur.test.ts).
//
// Everything Entur returns is treated as untrusted input: it is parsed
// defensively, strings are cut to a fixed length and only a small, fixed
// shape is passed on to the app.

export const GEOCODER_URL = 'https://api.entur.io/geocoder/v1/autocomplete';
export const JOURNEY_PLANNER_URL = 'https://api.entur.io/journey-planner/v3/graphql';

export const MAX_ADDRESS = 120; // = events.location / households.home_address CHECK
const MAX_TRIPS = 5;
const MAX_LEGS = 12;
const MAX_TEXT = 80;

export const MODES = ['foot', 'bus', 'tram', 'metro', 'rail', 'water', 'coach', 'air', 'other'] as const;
export type Mode = (typeof MODES)[number];

export interface Place {
  label: string;
  lat: number;
  lon: number;
}

export interface Leg {
  mode: Mode;
  /** Public line code, e.g. "31" or "L2"; null for walking. */
  line: string | null;
  /** Destination shown on the vehicle, e.g. "Tonsenhagen". */
  towards: string | null;
  from: string;
  to: string;
  start: string;
  end: string;
  minutes: number;
}

export interface Trip {
  start: string;
  end: string;
  minutes: number;
  legs: Leg[];
}

/** What the transit-route function returns to the app. */
export interface RouteResult {
  from: string;
  to: string;
  /** true: trips arrive before `time`; false: trips leave after it. */
  arriveBy: boolean;
  time: string;
  trips: Trip[];
}

export const TRIP_QUERY = `
query Trip($from: Location!, $to: Location!, $dateTime: DateTime!, $arriveBy: Boolean!) {
  trip(from: $from, to: $to, dateTime: $dateTime, arriveBy: $arriveBy, numTripPatterns: ${MAX_TRIPS}) {
    tripPatterns {
      expectedStartTime
      expectedEndTime
      duration
      legs {
        mode
        expectedStartTime
        expectedEndTime
        duration
        fromPlace { name }
        toPlace { name }
        line { publicCode }
        fromEstimatedCall { destinationDisplay { frontText } }
      }
    }
  }
}`;

const str = (v: unknown, max = MAX_TEXT): string | null =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const iso = (v: unknown): string | null => {
  const s = str(v, 40);
  return s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null;
};
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Normalise a free-text address; null if empty or too long. */
export function cleanAddress(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.replace(/\s+/g, ' ').trim();
  return s && s.length <= MAX_ADDRESS ? s : null;
}

export function geocoderUrl(text: string): string {
  const p = new URLSearchParams({ text, size: '1', lang: 'no', 'boundary.country': 'NOR' });
  return `${GEOCODER_URL}?${p.toString()}`;
}

/** First hit of a geocoder (Pelias GeoJSON) response, or null. */
export function parseGeocode(json: unknown): Place | null {
  const f = obj(arr(obj(json).features)[0]);
  const [lon, lat] = arr(obj(f.geometry).coordinates).map(num);
  if (lat == null || lon == null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const props = obj(f.properties);
  const label = str(props.label) ?? str(props.name);
  return label ? { label, lat, lon } : null;
}

/**
 * When to travel. A timed event in the future: arrive before it starts.
 * An all-day event later on: leave at 09:00 that day (starts_at is the
 * household's local midnight). Anything else: leave now.
 */
export function planTime(event: { starts_at: string; all_day: boolean }, now: Date): { dateTime: string; arriveBy: boolean } {
  const start = Date.parse(event.starts_at);
  if (!event.all_day && start - now.getTime() > 5 * 60_000) return { dateTime: new Date(start).toISOString(), arriveBy: true };
  const morning = start + 9 * 3600_000;
  if (event.all_day && morning > now.getTime()) return { dateTime: new Date(morning).toISOString(), arriveBy: false };
  return { dateTime: now.toISOString(), arriveBy: false };
}

export function tripVariables(from: Place, to: Place, when: { dateTime: string; arriveBy: boolean }) {
  const loc = (p: Place) => ({ name: p.label, coordinates: { latitude: p.lat, longitude: p.lon } });
  return { from: loc(from), to: loc(to), dateTime: when.dateTime, arriveBy: when.arriveBy };
}

function parseMode(v: unknown): Mode {
  return (MODES as readonly string[]).includes(v as string) ? (v as Mode) : 'other';
}

function parseLeg(v: unknown): Leg | null {
  const l = obj(v);
  const start = iso(l.expectedStartTime);
  const end = iso(l.expectedEndTime);
  const seconds = num(l.duration);
  if (!start || !end || seconds == null) return null;
  const mode = parseMode(l.mode);
  return {
    mode,
    line: mode === 'foot' ? null : str(obj(l.line).publicCode, 12),
    towards: mode === 'foot' ? null : str(obj(obj(l.fromEstimatedCall).destinationDisplay).frontText),
    from: str(obj(l.fromPlace).name) ?? '',
    to: str(obj(l.toPlace).name) ?? '',
    start,
    end,
    minutes: Math.max(1, Math.round(seconds / 60)),
  };
}

/** Trip patterns from a journey-planner response; [] when there are none. */
export function parseTrips(json: unknown): Trip[] {
  const patterns = arr(obj(obj(obj(json).data).trip).tripPatterns).slice(0, MAX_TRIPS);
  const trips: Trip[] = [];
  for (const p of patterns.map(obj)) {
    const start = iso(p.expectedStartTime);
    const end = iso(p.expectedEndTime);
    const seconds = num(p.duration);
    const legs = arr(p.legs).slice(0, MAX_LEGS).map(parseLeg);
    if (!start || !end || seconds == null || legs.length === 0 || legs.some((l) => l == null)) continue;
    trips.push({ start, end, minutes: Math.max(1, Math.round(seconds / 60)), legs: legs as Leg[] });
  }
  return trips;
}
