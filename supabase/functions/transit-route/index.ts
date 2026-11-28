// Public transport route to a calendar event (Entur journey planner).
//
// Request:  POST { event_id: uuid, from?: string }   (Authorization: user JWT)
// Response: RouteResult (see ./entur.ts) or { error: code }
//
// Security and privacy:
//  * Runs with the CALLER's JWT and the publishable key, never the service
//    role: the event and the household's home address are read through RLS,
//    so a user can only route to events in their own households.
//  * The app sends only the event id (plus an optional typed start address).
//    The destination comes from the database, so the function is not an
//    open proxy to Entur.
//  * Entur sees the two addresses, the time and Supabase's IP address, never
//    the user's IP, name or account. Nothing is stored or logged.
//  * Fixed upstream hosts (no user-controlled URLs), 8 s timeouts, responses
//    parsed defensively and cut down to a small fixed shape.
import { createClient } from 'npm:@supabase/supabase-js@2';

import {
  JOURNEY_PLANNER_URL,
  TRIP_QUERY,
  cleanAddress,
  geocoderUrl,
  parseGeocode,
  parseTrips,
  planTime,
  tripVariables,
  type Place,
  type RouteResult,
} from './entur.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Entur asks every client to identify itself as "<company>-<application>".
const CLIENT_NAME = Deno.env.get('ENTUR_CLIENT_NAME') ?? 'heimvis-app';
const TIMEOUT_MS = 8000;

// The web dev build calls from another origin. Auth is a bearer token, not a
// cookie, so a wildcard origin does not let other sites act as the user.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

// Best-effort per-instance limit so one account cannot burn the shared Entur
// quota. Instances are short-lived, so this caps bursts, not daily use.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;
const hits = new Map<string, number[]>();
function limited(uid: string): boolean {
  const now = Date.now();
  const recent = (hits.get(uid) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(uid, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

class Upstream extends Error {}

async function entur(url: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetch(url, {
    ...init,
    headers: { ...(init.headers ?? {}), 'ET-Client-Name': CLIENT_NAME, Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: 'error',
  }).catch(() => {
    throw new Upstream();
  });
  if (!res.ok) throw new Upstream();
  return res.json().catch(() => {
    throw new Upstream();
  });
}

const geocode = async (text: string): Promise<Place | null> => parseGeocode(await entur(geocoderUrl(text)));

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return json(401, { error: 'unauthorized' });

  let body: { event_id?: unknown; from?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'bad_request' });
  }
  if (typeof body.event_id !== 'string' || !UUID.test(body.event_id)) return json(400, { error: 'bad_request' });
  const typedFrom = body.from == null || body.from === '' ? null : cleanAddress(body.from);
  if (body.from != null && body.from !== '' && !typedFrom) return json(400, { error: 'bad_request' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: user, error: userErr } = await db.auth.getUser(auth.slice(7));
  if (userErr || !user.user) return json(401, { error: 'unauthorized' });
  if (limited(user.user.id)) return json(429, { error: 'rate_limited' });

  // RLS: returns nothing unless the caller is an active member of the event's household.
  const { data: ev } = await db
    .from('events')
    .select('location, starts_at, all_day, households(home_address)')
    .eq('id', body.event_id)
    .maybeSingle();
  if (!ev) return json(404, { error: 'not_found' });

  const to = cleanAddress(ev.location);
  if (!to) return json(422, { error: 'no_destination' });
  const home = (ev.households as { home_address?: string | null } | null)?.home_address;
  const from = typedFrom ?? cleanAddress(home);
  if (!from) return json(422, { error: 'no_origin' });

  try {
    const [a, b] = await Promise.all([geocode(from), geocode(to)]);
    if (!a) return json(422, { error: 'origin_not_found' });
    if (!b) return json(422, { error: 'destination_not_found' });

    const when = planTime(ev, new Date());
    const result = await entur(JOURNEY_PLANNER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: TRIP_QUERY, variables: tripVariables(a, b, when) }),
    });
    const out: RouteResult = { from: a.label, to: b.label, arriveBy: when.arriveBy, time: when.dateTime, trips: parseTrips(result) };
    return json(200, out);
  } catch (e) {
    if (e instanceof Upstream) return json(502, { error: 'upstream' });
    console.error('transit-route failed'); // no addresses or ids in logs
    return json(500, { error: 'internal' });
  }
});
