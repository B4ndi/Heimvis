import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, ErrorText, Input, Loading, Row, Screen, Txt, useFeatureColors, type IconName } from '@/components/ui';
import { useEvent } from '@/features/calendar';
import { TransitError, useTransitRoute, type Leg, type Mode, type Trip } from '@/features/transit';
import { t } from '@/i18n';
import { fmt } from '@/lib/dates';
import { userMessage } from '@/lib/errors';
import { useHousehold } from '@/providers/HouseholdProvider';

const ICONS: Record<Mode, IconName> = {
  foot: 'walk-outline',
  bus: 'bus-outline',
  coach: 'bus-outline',
  tram: 'train-outline',
  rail: 'train-outline',
  metro: 'subway-outline',
  water: 'boat-outline',
  air: 'airplane-outline',
  other: 'navigate-outline',
};

/** Public transport to an event's location (?id=…), from the household address or a typed one. */
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = useEvent(id);
  const { active } = useHousehold();
  const home = active?.households.home_address ?? '';
  const [draft, setDraft] = useState(home);
  const [from, setFrom] = useState(home);
  // The household address is read on the server; only a different, typed address is sent.
  const typed = from.trim() === home.trim() ? '' : from;
  const ready = !!event.data?.location && !!from.trim();
  const route = useTransitRoute(ready ? id : undefined, typed);

  if (!event.data) return event.error ? <ErrorText message={userMessage(event.error)} /> : <Loading />;
  const e = event.data;

  return (
    <Screen feature="calendar" edges={['bottom']}>
      <Stack.Screen options={{ title: t.transit.title }} />
      <Card style={{ gap: 12 }}>
        <View style={{ gap: 2 }}>
          <Txt variant="heading">{e.title}</Txt>
          <Txt variant="small">
            {fmt.dayLabel(new Date(e.starts_at))}
            {e.all_day ? '' : ` · ${fmt.time(e.starts_at)}`}
          </Txt>
        </View>
        <Input
          label={t.transit.from}
          value={draft}
          onChangeText={setDraft}
          maxLength={120}
          autoComplete="street-address"
          returnKeyType="search"
          onSubmitEditing={() => setFrom(draft)}
        />
        <Txt variant="small">
          {t.transit.to}: {e.location}
        </Txt>
        {draft.trim() !== from.trim() ? (
          <Button title={t.transit.search} icon="search" small onPress={() => setFrom(draft)} disabled={!draft.trim()} />
        ) : null}
      </Card>

      {!from.trim() ? (
        <Card style={{ gap: 6 }}>
          <Txt>{t.transit.needFrom}</Txt>
          <Txt variant="small">{t.transit.setHomeHint}</Txt>
        </Card>
      ) : route.isLoading ? (
        <Loading />
      ) : route.error ? (
        <ErrorText message={transitMessage(route.error)} />
      ) : route.data ? (
        <>
          <Txt variant="label" style={{ marginTop: 4 }}>
            {(route.data.arriveBy ? t.transit.arriveBy : t.transit.leaveAfter)(fmt.time(route.data.time))}
          </Txt>
          {route.data.trips.length === 0 ? <Txt variant="muted">{t.transit.noTrips}</Txt> : null}
          {route.data.trips.map((trip) => (
            <TripCard key={`${trip.start}-${trip.end}-${trip.legs.length}`} trip={trip} />
          ))}
          <Txt variant="small" style={{ textAlign: 'center' }}>
            {t.transit.attribution}
          </Txt>
        </>
      ) : null}
    </Screen>
  );
}

function transitMessage(err: unknown): string {
  if (!(err instanceof TransitError)) return userMessage(err);
  switch (err.code) {
    case 'no_origin':
      return t.transit.needFrom;
    case 'origin_not_found':
      return t.transit.originNotFound;
    case 'destination_not_found':
      return t.transit.destinationNotFound;
    case 'rate_limited':
      return t.errors.tooMany;
    case 'upstream':
      return t.transit.unavailable;
  }
}

function TripCard({ trip }: { trip: Trip }) {
  const f = useFeatureColors('calendar');
  return (
    <Card style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt variant="heading">
          {fmt.time(trip.start)}–{fmt.time(trip.end)}
        </Txt>
        <Txt style={{ color: f.fg, fontWeight: '700' }}>{t.transit.minutes(trip.minutes)}</Txt>
      </Row>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {trip.legs.map((leg, i) => (
          <LegChip key={i} leg={leg} />
        ))}
      </Row>
      <View style={{ gap: 4 }}>
        {trip.legs.map((leg, i) => (
          <Txt key={i} variant="small">
            {leg.mode === 'foot'
              ? t.transit.walkTo(leg.to, leg.minutes)
              : t.transit.take(
                  [t.transit.modes[leg.mode], leg.line].filter(Boolean).join(' '),
                  leg.towards,
                  leg.from,
                  fmt.time(leg.start),
                )}
          </Txt>
        ))}
      </View>
    </Card>
  );
}

function LegChip({ leg }: { leg: Leg }) {
  const f = useFeatureColors('calendar');
  const text = leg.mode === 'foot' ? `${leg.minutes}` : (leg.line ?? t.transit.modes[leg.mode]);
  const label = leg.mode === 'foot' ? t.transit.walk(leg.minutes) : `${t.transit.modes[leg.mode]} ${leg.line ?? ''}`.trim();
  return (
    <View
      aria-label={label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: leg.mode === 'foot' ? 'transparent' : f.bg,
        borderWidth: leg.mode === 'foot' ? 1 : 0,
        borderColor: f.bg,
      }}>
      <Ionicons name={ICONS[leg.mode]} size={14} color={f.fg} />
      <Txt style={{ color: f.fg, fontWeight: '700', fontSize: 13 }}>{text}</Txt>
    </View>
  );
}
