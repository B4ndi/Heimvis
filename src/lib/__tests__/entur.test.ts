import {
  MAX_ADDRESS,
  TRIP_QUERY,
  cleanAddress,
  geocoderUrl,
  parseGeocode,
  parseTrips,
  planTime,
  tripVariables,
} from '../../../supabase/functions/transit-route/entur';

describe('cleanAddress', () => {
  it('trims and collapses whitespace', () => {
    expect(cleanAddress('  Karl Johans   gate 1,\nOslo ')).toBe('Karl Johans gate 1, Oslo');
  });
  it('rejects empty, too long and non-strings', () => {
    expect(cleanAddress('   ')).toBeNull();
    expect(cleanAddress('x'.repeat(MAX_ADDRESS + 1))).toBeNull();
    expect(cleanAddress(42)).toBeNull();
    expect(cleanAddress(null)).toBeNull();
  });
});

describe('geocoderUrl', () => {
  it('encodes the text and limits the search to Norway', () => {
    const u = new URL(geocoderUrl('Storgata 1 & 2?x=y#z'));
    expect(u.origin + u.pathname).toBe('https://api.entur.io/geocoder/v1/autocomplete');
    expect(u.searchParams.get('text')).toBe('Storgata 1 & 2?x=y#z');
    expect(u.searchParams.get('boundary.country')).toBe('NOR');
    expect(u.searchParams.get('size')).toBe('1');
  });
});

describe('parseGeocode', () => {
  it('reads the first feature', () => {
    const json = {
      features: [{ geometry: { coordinates: [10.75, 59.91] }, properties: { label: 'Jernbanetorget, Oslo', name: 'Jernbanetorget' } }],
    };
    expect(parseGeocode(json)).toEqual({ label: 'Jernbanetorget, Oslo', lat: 59.91, lon: 10.75 });
  });
  it('returns null for no hits or junk', () => {
    expect(parseGeocode({ features: [] })).toBeNull();
    expect(parseGeocode(null)).toBeNull();
    expect(parseGeocode('nope')).toBeNull();
    expect(parseGeocode({ features: [{ geometry: { coordinates: ['a', 'b'] }, properties: { label: 'X' } }] })).toBeNull();
    expect(parseGeocode({ features: [{ geometry: { coordinates: [10, 500] }, properties: { label: 'X' } }] })).toBeNull();
    expect(parseGeocode({ features: [{ geometry: { coordinates: [10, 59] }, properties: {} }] })).toBeNull();
  });
  it('cuts long labels', () => {
    const json = { features: [{ geometry: { coordinates: [10, 59] }, properties: { label: 'x'.repeat(500) } }] };
    expect(parseGeocode(json)!.label).toHaveLength(80);
  });
});

describe('planTime', () => {
  const now = new Date('2026-12-01T12:00:00Z');
  it('arrives by the start of a future timed event', () => {
    expect(planTime({ starts_at: '2026-12-01T18:00:00Z', all_day: false }, now)).toEqual({
      dateTime: '2026-12-01T18:00:00.000Z',
      arriveBy: true,
    });
  });
  it('leaves now for an event that has started or starts within minutes', () => {
    expect(planTime({ starts_at: '2026-12-01T11:00:00Z', all_day: false }, now)).toEqual({ dateTime: now.toISOString(), arriveBy: false });
    expect(planTime({ starts_at: '2026-12-01T12:03:00Z', all_day: false }, now).arriveBy).toBe(false);
  });
  it('leaves at 09:00 local on a future all-day event, else now', () => {
    // 2026-12-04 00:00 in Oslo (UTC+1)
    expect(planTime({ starts_at: '2026-12-03T23:00:00Z', all_day: true }, now)).toEqual({
      dateTime: '2026-12-04T08:00:00.000Z',
      arriveBy: false,
    });
    expect(planTime({ starts_at: '2026-11-30T23:00:00Z', all_day: true }, now)).toEqual({ dateTime: now.toISOString(), arriveBy: false });
  });
});

describe('tripVariables', () => {
  it('sends coordinates and the time, and the query takes them as variables', () => {
    const v = tripVariables({ label: 'A', lat: 59.9, lon: 10.7 }, { label: 'B', lat: 59.95, lon: 10.8 }, { dateTime: 'T', arriveBy: true });
    expect(v).toEqual({
      from: { name: 'A', coordinates: { latitude: 59.9, longitude: 10.7 } },
      to: { name: 'B', coordinates: { latitude: 59.95, longitude: 10.8 } },
      dateTime: 'T',
      arriveBy: true,
    });
    // user text never ends up inside the GraphQL document itself
    expect(TRIP_QUERY).toContain('$from: Location!');
    expect(TRIP_QUERY).toContain('arriveBy: $arriveBy');
  });
});

describe('parseTrips', () => {
  const leg = (o: Record<string, unknown>) => ({
    expectedStartTime: '2026-12-01T18:10:00+01:00',
    expectedEndTime: '2026-12-01T18:30:00+01:00',
    duration: 1200,
    fromPlace: { name: 'Jernbanetorget' },
    toPlace: { name: 'Carl Berners plass' },
    ...o,
  });
  const response = {
    data: {
      trip: {
        tripPatterns: [
          {
            expectedStartTime: '2026-12-01T18:05:00+01:00',
            expectedEndTime: '2026-12-01T18:34:00+01:00',
            duration: 1740,
            legs: [
              leg({ mode: 'foot', duration: 290, line: { publicCode: 'should be dropped' } }),
              leg({ mode: 'metro', line: { publicCode: '5' }, fromEstimatedCall: { destinationDisplay: { frontText: 'Vestli' } } }),
              leg({ mode: 'hovercraft', line: null }),
            ],
          },
        ],
      },
    },
  };

  it('keeps a small fixed shape', () => {
    const [trip] = parseTrips(response);
    expect(trip).toEqual({
      start: '2026-12-01T17:05:00.000Z',
      end: '2026-12-01T17:34:00.000Z',
      minutes: 29,
      legs: [
        expect.objectContaining({ mode: 'foot', line: null, towards: null, minutes: 5 }),
        expect.objectContaining({ mode: 'metro', line: '5', towards: 'Vestli', from: 'Jernbanetorget', minutes: 20 }),
        expect.objectContaining({ mode: 'other', line: null }),
      ],
    });
  });
  it('drops broken patterns and survives junk', () => {
    const broken = { data: { trip: { tripPatterns: [{ expectedStartTime: 'nope', legs: [] }, { legs: 'x' }] } } };
    expect(parseTrips(broken)).toEqual([]);
    expect(parseTrips(null)).toEqual([]);
    expect(parseTrips({ errors: [{ message: 'boom' }] })).toEqual([]);
  });
  it('caps the number of trips', () => {
    const many = { data: { trip: { tripPatterns: Array(20).fill(response.data.trip.tripPatterns[0]) } } };
    expect(parseTrips(many)).toHaveLength(5);
  });
});
