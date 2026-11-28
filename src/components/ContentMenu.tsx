import { router } from 'expo-router';
import { useState } from 'react';

import { ActionSheet, IconButton, type SheetAction } from '@/components/ui';
import { useModeration } from '@/features/moderation';
import { t } from '@/i18n';
import { userMessage } from '@/lib/errors';
import { useUserId } from '@/providers/AuthProvider';
import { useHousehold, useHouseholdId } from '@/providers/HouseholdProvider';

/**
 * The one "…" menu on a post or comment. It collects what you may do with it
 * (`actions`, such as edit or pin, and `onDelete` with a confirmation step) and,
 * on someone else's content, report and block. Keeps the card free of icon rows.
 */
export function ContentMenu({
  kind,
  id,
  authorId,
  actions = [],
  onDelete,
  deleteTitle,
}: {
  kind: 'post' | 'comment';
  id: string;
  authorId: string;
  actions?: SheetAction[];
  /** Shown as "Delete" with a confirmation sheet; leave out when you may not delete. */
  onDelete?: () => Promise<unknown> | void;
  deleteTitle?: string;
}) {
  const hh = useHouseholdId();
  const me = useUserId();
  const { nameOf } = useHousehold();
  const m = useModeration(hh);
  const [open, setOpen] = useState<'menu' | 'block' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const name = nameOf(authorId);
  const mine = authorId === me;

  const close = () => {
    setOpen(null);
    setError(null);
  };

  async function run(fn: () => Promise<unknown> | void) {
    setError(null);
    try {
      await fn();
      close();
    } catch (e) {
      setError(userMessage(e));
    }
  }

  const menu: SheetAction[] = [
    ...actions.map((a) => ({
      ...a,
      onPress: () => {
        close();
        // let the sheet finish closing first (iOS will not present a route over a dismissing <Modal>)
        setTimeout(a.onPress, 300);
      },
    })),
    ...(onDelete ? [{ label: t.common.delete, icon: 'trash-outline' as const, destructive: true, onPress: () => setOpen('delete') }] : []),
    ...(mine
      ? []
      : [
          {
            label: t.moderation.report,
            icon: 'flag-outline' as const,
            onPress: () => {
              close();
              // iOS refuses to present a modal route while an RN <Modal> is still dismissing
              setTimeout(() => router.push({ pathname: '/rapporter', params: { kind, id } }), 300);
            },
          },
          { label: t.moderation.block(name), icon: 'remove-circle-outline' as const, destructive: true, onPress: () => setOpen('block') },
        ]),
  ];
  if (menu.length === 0) return null;

  return (
    <>
      <IconButton icon="ellipsis-horizontal" label={t.moderation.moreFor(name)} size={20} onPress={() => setOpen('menu')} />
      <ActionSheet visible={open === 'menu'} title={t.moderation.more} onClose={close} actions={menu} />
      <ActionSheet
        visible={open === 'block'}
        title={t.moderation.blockTitle(name)}
        message={t.moderation.blockBody}
        onClose={close}
        error={error}
        actions={[{ label: t.moderation.blockConfirm, icon: 'remove-circle-outline', destructive: true, onPress: () => run(() => m.block.mutateAsync(authorId)) }]}
      />
      {onDelete ? (
        <ActionSheet
          visible={open === 'delete'}
          title={deleteTitle ?? t.common.delete}
          onClose={close}
          error={error}
          actions={[{ label: t.common.delete, icon: 'trash-outline', destructive: true, onPress: () => run(onDelete) }]}
        />
      ) : null}
    </>
  );
}
