import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { TripCard } from '@/components/TripCard';
import { Button, Card, ErrorText, Input, Loading, Screen, Txt } from '@/components/ui';
import { useEvent } from '@/features/calendar';
import { TransitError, useTransitRoute } from '@/features/transit';
import { t } from '@/i18n';
import { fmt } from '@/lib/dates';
import { userMessage } from '@/lib/errors';
import { useHousehold } from '@/providers/HouseholdProvider';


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
          {route.data.trips.map((trip, i) => (
            <TripCard key={`${trip.start}-${trip.end}-${trip.legs.length}`} trip={trip} initiallyOpen={i === 0} />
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
