import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Card, Row, Txt, useColors, useFeatureColors, type IconName } from '@/components/ui';
import type { Leg, Mode, Trip } from '@/features/transit';
import { t } from '@/i18n';
import { fmt } from '@/lib/dates';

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

export function TripCard({ trip, initiallyOpen }: { trip: Trip; initiallyOpen: boolean }) {
  const f = useFeatureColors('calendar');
  const [open, setOpen] = useState(initiallyOpen);
  const rides = trip.legs.filter((l) => l.mode !== 'foot');
  return (
    <Card style={{ gap: 10 }}>
      <Pressable
        role="button"
        aria-expanded={open}
        aria-label={`${fmt.time(trip.start)}–${fmt.time(trip.end)}, ${t.transit.minutes(trip.minutes)}. ${open ? t.transit.hideSteps : t.transit.showSteps}`}
        onPress={() => setOpen(!open)}
        style={{ gap: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt variant="heading">
            {fmt.time(trip.start)}–{fmt.time(trip.end)}
          </Txt>
          <Row style={{ gap: 6 }}>
            <Txt style={{ color: f.fg, fontWeight: '700' }}>{t.transit.minutes(trip.minutes)}</Txt>
            <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={f.fg} />
          </Row>
        </Row>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>
          {trip.legs.map((leg, i) => (
            <LegChip key={i} leg={leg} />
          ))}
        </Row>
        <Txt variant="small">{t.transit.changes(Math.max(0, rides.length - 1))}</Txt>
      </Pressable>
      {open ? <Steps trip={trip} /> : null}
    </Card>
  );
}

/** A timeline: where to get on, what to take, and where to get off or change. */
function Steps({ trip }: { trip: Trip }) {
  const f = useFeatureColors('calendar');
  const c = useColors();
  const rows: { time?: string; icon?: IconName; text: string; sub?: string; strong?: boolean; dot: boolean }[] = [];
  trip.legs.forEach((leg, i) => {
    const later = trip.legs.slice(i + 1);
    if (leg.mode === 'foot') {
      const last = later.length === 0;
      rows.push({ icon: 'walk-outline', text: last ? t.transit.walkToEnd(leg.minutes) : t.transit.walk(leg.minutes), dot: false });
      return;
    }
    const changesAfter = later.some((l) => l.mode !== 'foot');
    const name = [t.transit.modes[leg.mode], leg.line].filter(Boolean).join(' ');
    rows.push({ time: fmt.time(leg.start), icon: ICONS[leg.mode], text: t.transit.board(name, leg.towards), sub: t.transit.boardAt(leg.from), strong: true, dot: true });
    rows.push({ time: fmt.time(leg.end), text: (changesAfter ? t.transit.alightChange : t.transit.alight)(leg.to), strong: true, dot: true });
  });
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: f.bg, paddingTop: 10 }}>
      {rows.map((r, i) => (
        <Row key={i} style={{ alignItems: 'stretch', gap: 10 }}>
          <Txt style={{ width: 44, fontWeight: '700', fontSize: 14, color: c.text, paddingTop: 1 }}>{r.time ?? ''}</Txt>
          <View style={{ width: 14, alignItems: 'center' }}>
            <View style={{ position: 'absolute', top: i === 0 ? 8 : 0, bottom: i === rows.length - 1 ? undefined : 0, height: i === rows.length - 1 ? 8 : undefined, width: 2, backgroundColor: f.bg }} />
            {r.dot ? <View style={{ marginTop: 4, width: 12, height: 12, borderRadius: 6, backgroundColor: f.fg }} /> : null}
          </View>
          <View style={{ flex: 1, paddingBottom: 12, gap: 2 }}>
            <Row style={{ gap: 6, alignItems: 'flex-start' }}>
              {r.icon ? <Ionicons name={r.icon} size={16} color={r.strong ? f.fg : c.textSecondary} style={{ marginTop: 1 }} /> : null}
              <Txt style={{ flex: 1, fontWeight: r.strong ? '700' : '400', color: r.strong ? c.text : c.textSecondary }}>{r.text}</Txt>
            </Row>
            {r.sub ? <Txt variant="small">{r.sub}</Txt> : null}
          </View>
        </Row>
      ))}
    </View>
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
