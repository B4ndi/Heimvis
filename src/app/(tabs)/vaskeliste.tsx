import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { MeButton } from '@/components/MeButton';
import { ActionSheet, AddButton, Button, Card, Empty, ErrorText, FeatureHeader, FeatureScope, IconButton, Loading, Row, Screen, Txt, useFeatureColors } from '@/components/ui';
import { ZootBackdrop, ZootTagline } from '@/components/Zoot';
import { Zoot } from '@/constants/theme';
import { choreAssignee, isZootChore, useChoreHistory, useChoreMutations, useChores } from '@/features/chores';
import { t } from '@/i18n';
import { fmt, todayIn } from '@/lib/dates';
import { userMessage } from '@/lib/errors';
import { useUserId } from '@/providers/AuthProvider';
import { useHousehold, useHouseholdId } from '@/providers/HouseholdProvider';

export default function Chores() {
  const hh = useHouseholdId();
  const me = useUserId();
  const f = useFeatureColors('chores');
  const { nameOf, isAdmin, active } = useHousehold();
  const today = todayIn(active?.households.timezone); // the database's "today" for chores
  const chores = useChores(hh);
  const [showHistory, setShowHistory] = useState(false);
  const history = useChoreHistory(hh, showHistory);
  const m = useChoreMutations(hh);
  // "…" menu per chore, and a confirmation before deleting (its rotation is lost)
  const [menu, setMenu] = useState<{ id: string; title: string; canDelete: boolean; step: 'menu' | 'delete' } | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);
  const closeMenu = () => {
    setMenu(null);
    setMenuError(null);
  };
  async function removeChore(id: string) {
    setMenuError(null);
    try {
      await m.remove.mutateAsync(id);
      closeMenu();
    } catch (e) {
      setMenuError(userMessage(e));
    }
  }

  // Within each due-date group, show the next deadline first.
  const sorted = [...(chores.data ?? [])].sort(
    (a, b) => a.next_due.localeCompare(b.next_due) || Number(choreAssignee(b) === me) - Number(choreAssignee(a) === me),
  );

  const groups = [
    { title: t.chores.overdue, tasks: sorted.filter((task) => task.next_due < today) },
    { title: t.common.today, tasks: sorted.filter((task) => task.next_due === today) },
    { title: t.chores.upcoming, tasks: sorted.filter((task) => task.next_due > today) },
  ];

  return (
    <Screen feature="chores">
      <FeatureHeader
        icon="sparkles"
        title={t.tabs.chores}
        right={
          <Row style={{ gap: 10 }}>
            <AddButton label={t.chores.new} onPress={() => router.push('/ny-oppgave')} />
            <MeButton />
          </Row>
        }
      />
      {chores.isLoading ? <Loading /> : null}
      {chores.error ? <ErrorText message={userMessage(chores.error)} /> : null}
      {m.complete.error ? <ErrorText message={userMessage(m.complete.error)} /> : null}
      {chores.data?.length === 0 ? (
        <Empty
          title={t.chores.emptyTitle}
          text={t.chores.empty}
          action={{ label: t.chores.new, icon: 'add', onPress: () => router.push('/ny-oppgave') }}
        />
      ) : null}

      {groups.filter((group) => group.tasks.length > 0).map(({ title, tasks }) => (
        <View key={title} style={{ gap: 12 }}>
          <Txt variant="heading" accessibilityRole="header">{title}</Txt>
          {tasks.map((ch) => {
            const who = choreAssignee(ch);
            const mine = who === me;
            const overdue = ch.next_due < today;
            const zoot = isZootChore(ch.title);
            const accent = zoot ? Zoot.accent : f.fg;
            return (
              <FeatureScope key={ch.id} feature={zoot ? 'zoot' : 'chores'}>
                <Card tint={zoot ? Zoot.card : undefined} style={{ gap: 12, overflow: 'hidden' }}>
                  {zoot ? <ZootBackdrop /> : null}
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt variant="heading" style={[{ fontSize: 18 }, zoot && { color: Zoot.text }]}>
                        {ch.title}
                      </Txt>
                      <Txt variant={overdue ? 'error' : 'small'} style={zoot ? { color: overdue ? Zoot.overdue : Zoot.muted } : undefined}>
                        {t.chores.rec[ch.recurrence]} · {overdue ? `${t.chores.overdue} · ` : ''}
                        {t.chores.due(fmt.date(ch.next_due))}
                      </Txt>
                      {zoot ? <ZootTagline seed={ch.id} /> : null}
                    </View>
                    <IconButton
                      icon="ellipsis-horizontal"
                      label={`${t.moderation.more}: ${ch.title}`}
                      size={20}
                      color={zoot ? Zoot.muted : undefined}
                      onPress={() => setMenu({ id: ch.id, title: ch.title, canDelete: ch.created_by === me || isAdmin, step: 'menu' })}
                    />
                  </Row>

                  {/* Rotation: everyone in order, the current person ringed */}
                  {ch.rotation.length ? (
                    <Row style={{ gap: 6 }}>
                      {ch.rotation.map((uid, i) => {
                        const current = i === ch.rotation_index % ch.rotation.length;
                        return (
                          <View
                            key={uid}
                            style={{ padding: 2, borderRadius: 20, borderWidth: 2, borderColor: current ? accent : 'transparent', opacity: current ? 1 : 0.55 }}>
                            <Avatar userId={uid} size={30} />
                          </View>
                        );
                  })}
                  <Txt style={{ marginLeft: 4, fontWeight: '600', color: accent, flexShrink: 1 }} numberOfLines={1}>
                    {who ? (mine ? t.chores.yourTurn : t.chores.whoseTurn(nameOf(who))) : ''}
                  </Txt>
                </Row>
              ) : null}

              <Button
                title={zoot ? t.chores.zoot.done : t.chores.done}
                icon={zoot ? 'cloud' : 'checkmark'}
                small
                variant={mine || zoot ? 'primary' : 'secondary'}
                onPress={() => m.complete.mutate(ch.id)}
                loading={m.complete.isPending && m.complete.variables === ch.id}
              />
            </Card>
          </FeatureScope>
        );
          })}
        </View>
      ))}
      <Button title={showHistory ? t.chores.hideHistory : t.chores.showHistory} variant="secondary"
        onPress={() => setShowHistory(!showHistory)} />
      {showHistory ? (
        <Card>
          {history.isLoading ? <Loading /> : null}
          {history.error ? <ErrorText message={userMessage(history.error)} /> : null}
          {history.data?.length === 0 ? <Txt variant="muted">{t.chores.emptyHistory}</Txt> : null}
          {history.data?.map((entry) => (
            <View key={entry.id}>
              <Txt>{entry.chores?.title}</Txt>
              <Txt variant="small">{nameOf(entry.completed_by)} · {fmt.dateTime(entry.completed_at)}</Txt>
            </View>
          ))}
        </Card>
      ) : null}
      <ActionSheet
        visible={menu?.step === 'menu'}
        title={menu?.title ?? ''}
        onClose={closeMenu}
        actions={[
          {
            label: t.common.edit,
            icon: 'create-outline',
            onPress: () => {
              const id = menu!.id;
              closeMenu();
              setTimeout(() => router.push({ pathname: '/ny-oppgave', params: { id } }), 300);
            },
          },
          ...(menu?.canDelete
            ? [{ label: t.common.delete, icon: 'trash-outline' as const, destructive: true, onPress: () => setMenu({ ...menu, step: 'delete' }) }]
            : []),
        ]}
      />
      <ActionSheet
        visible={menu?.step === 'delete'}
        title={t.chores.deleteConfirm(menu?.title ?? '')}
        message={t.chores.deleteBody}
        onClose={closeMenu}
        error={menuError}
        actions={[{ label: t.common.delete, icon: 'trash-outline', destructive: true, onPress: () => removeChore(menu!.id) }]}
      />
    </Screen>
  );
}
