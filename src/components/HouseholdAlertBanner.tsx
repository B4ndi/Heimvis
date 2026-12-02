import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, IconButton, Row, Txt } from '@/components/ui';
import { t } from '@/i18n';
import { useHousehold } from '@/providers/HouseholdProvider';

export function HouseholdAlertBanner() {
  const { alert, dismissAlert } = useHousehold();
  const { top } = useSafeAreaInsets();
  if (!alert) return null;

  function open() {
    if (!alert) return;
    dismissAlert();
    if (alert.kind === 'poll') {
      router.navigate({ pathname: '/(tabs)/avstemninger', params: { poll: alert.id } });
    } else {
      router.push({ pathname: '/oppslag/[id]', params: { id: alert.id } });
    }
  }

  return (
    <View style={{ position: 'absolute', top: top + 8, left: 12, right: 12, zIndex: 10 }}>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt accessibilityRole="alert">{t.alerts[alert.kind]}</Txt>
          <IconButton icon="close" label={t.common.cancel} onPress={dismissAlert} />
        </Row>
        <Button title={t.alerts.open} onPress={open} small />
      </Card>
    </View>
  );
}
