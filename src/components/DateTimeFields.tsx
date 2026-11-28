import { Ionicons } from '@expo/vector-icons';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, IconButton, Row, Txt, styles, useColors, useFeature } from '@/components/ui';
import { t } from '@/i18n';
import { fmt, parseInputDate } from '@/lib/dates';

// Pure JavaScript pickers: no native module, so they work in Expo Go, on the
// web build and in existing store builds via an over-the-air update.
// Values stay the same strings the forms already use ("DD.MM.YYYY", "HH:MM").

const WEEK = { weekStartsOn: 1 as const };

function Field({ label, value, icon, onPress }: { label: string; value: string; icon: 'calendar-outline' | 'time-outline'; onPress: () => void }) {
  const c = useColors();
  const f = useFeature();
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <Txt variant="small">{label}</Txt>
      <Pressable
        role="button"
        aria-label={`${label}: ${value}`}
        onPress={onPress}
        style={({ pressed }) => [styles.input, styles.row, { backgroundColor: c.field, opacity: pressed ? 0.7 : 1 }]}>
        <Ionicons name={icon} size={18} color={f.fg} />
        <Text style={{ color: c.text, fontSize: 16, flex: 1 }}>{value}</Text>
      </Pressable>
    </View>
  );
}

function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const c = useColors();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetWrap}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)' }]} onPress={onClose} aria-hidden />
        <View role="dialog" aria-label={title} style={[styles.sheet, { backgroundColor: c.card }]}>
          <Txt variant="heading">{title}</Txt>
          {children}
        </View>
      </View>
    </Modal>
  );
}

/** Date field ("DD.MM.YYYY") that opens a month calendar. */
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const iso = parseInputDate(value);
  const current = iso ? new Date(`${iso}T12:00:00`) : new Date();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => startOfMonth(current));
  const c = useColors();
  const f = useFeature();
  const days = eachDayOfInterval({ start: startOfWeek(month, WEEK), end: endOfWeek(endOfMonth(month), WEEK) });

  return (
    <>
      <Field
        label={label}
        icon="calendar-outline"
        value={iso ? fmt.dayLabel(current) : value}
        onPress={() => {
          setMonth(startOfMonth(current));
          setOpen(true);
        }}
      />
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton icon="chevron-back" label={t.calendar.prevMonth} color={f.fg} onPress={() => setMonth(addMonths(month, -1))} />
          <Txt variant="heading" style={{ textTransform: 'capitalize' }}>
            {fmt.monthTitle(month)}
          </Txt>
          <IconButton icon="chevron-forward" label={t.calendar.nextMonth} color={f.fg} onPress={() => setMonth(addMonths(month, 1))} />
        </Row>
        <View style={{ flexDirection: 'row' }}>
          {days.slice(0, 7).map((d) => (
            <Text key={d.toISOString()} style={{ flex: 1, textAlign: 'center', color: c.textSecondary, fontSize: 12, fontWeight: '600' }}>
              {fmt.weekdayShort(d)}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {days.map((d) => {
            const sel = isSameDay(d, current) && !!iso;
            const inMonth = isSameMonth(d, month);
            const today = isToday(d);
            return (
              <Pressable
                key={d.toISOString()}
                role="button"
                aria-label={fmt.dayLabel(d)}
                aria-selected={sel}
                onPress={() => {
                  onChange(fmt.inputDate(d));
                  setOpen(false);
                }}
                style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: sel ? f.fg : today ? f.bg : 'transparent',
                  }}>
                  <Text
                    style={{
                      color: sel ? f.onFg : inMonth ? (today ? f.fg : c.text) : c.textSecondary,
                      opacity: inMonth ? 1 : 0.5,
                      fontWeight: sel || today ? '700' : '500',
                      fontSize: 15,
                    }}>
                    {d.getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Button title={t.common.cancel} variant="ghost" onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

/** Time field ("HH:MM") that opens hour and minute columns (5-minute steps). */
export function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  const [hour, setHour] = useState(m ? m[1].padStart(2, '0') : '18');
  const [minute, setMinute] = useState(m ? m[2] : '00');
  const [open, setOpen] = useState(false);
  const c = useColors();

  return (
    <>
      <Field
        label={label}
        icon="time-outline"
        value={value}
        onPress={() => {
          if (m) {
            setHour(m[1].padStart(2, '0'));
            setMinute(m[2]);
          }
          setOpen(true);
        }}
      />
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <Text style={{ textAlign: 'center', fontSize: 34, fontWeight: '700', color: c.text }}>
          {hour}:{minute}
        </Text>
        <Column label={t.calendar.hour} items={HOURS} value={hour} onPick={setHour} />
        <Column label={t.calendar.minute} items={MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort()} value={minute} onPick={setMinute} />
        <Button
          title={t.common.confirm}
          onPress={() => {
            onChange(`${hour}:${minute}`);
            setOpen(false);
          }}
        />
        <Button title={t.common.cancel} variant="ghost" onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

function Column({ label, items, value, onPick }: { label: string; items: string[]; value: string; onPick: (v: string) => void }) {
  const c = useColors();
  const f = useFeature();
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="small" style={{ textAlign: 'center' }}>
        {label}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
        {items.map((it) => {
          const sel = it === value;
          return (
            <Pressable
              key={it}
              role="button"
              aria-label={`${label} ${it}`}
              aria-selected={sel}
              onPress={() => onPick(it)}
              style={{
                width: 38,
                paddingVertical: 7,
                borderRadius: 10,
                alignItems: 'center',
                backgroundColor: sel ? f.fg : c.field,
              }}>
              <Text style={{ color: sel ? f.onFg : c.text, fontWeight: sel ? '700' : '500', fontSize: 15 }}>{it}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
