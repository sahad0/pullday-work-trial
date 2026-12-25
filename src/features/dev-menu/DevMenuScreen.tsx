import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { RevealPreview } from '@/features/reveal/RevealPreview';
import { spacing } from '@/theme';

import { DaySections } from './DaySections';
import { RevealSection } from './RevealSection';
import { Section } from './Section';
import { ServerSection } from './ServerSection';
import { StatusSection } from './StatusSection';
import { useDevMenu } from './useDevMenu';

// Tools for testers. Opened from Settings with a test account, by holding the big word "pullday" of sign-in,
// or with the link pullday-test://dev-menu.
export default function DevMenuScreen() {
  const { user, action, server, preview, close, blockJs } = useDevMenu();

  return (
    <>
      <Screen padded={false}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: spacing.xl,
            paddingRight: spacing.md,
            paddingVertical: spacing.sm,
          }}
        >
          <AppText variant="subhead" accessibilityRole="header" style={{ flex: 1 }}>
            Developer menu
          </AppText>
          <IconButton
            testID="dev-menu-close"
            icon="close"
            accessibilityLabel="Close"
            onPress={close}
          />
        </View>
        <ScrollView
          testID="dev-menu"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap: spacing.lg,
            paddingHorizontal: spacing.xl,
            paddingBottom: spacing.xl,
          }}
        >
          <StatusSection user={user} serverUrl={server.current} />
          <DaySections action={action} signedIn={user !== undefined} />
          <RevealSection preview={preview} signedIn={user !== undefined} />
          <ServerSection server={server} disabled={action.isPending} />
          <Section
            title="Performance"
            note="Closes the menu. The block starts one second after the press and lasts two seconds. Animations should keep moving, buttons should wait."
          >
            <Button
              testID="dev-block-js"
              variant="secondary"
              label="Block JS for 2 seconds"
              onPress={blockJs}
            />
          </Section>
        </ScrollView>
      </Screen>
      {/* On top, so the menu keeps its place. */}
      {preview.card ? (
        <View style={StyleSheet.absoluteFill}>
          <RevealPreview card={preview.card} onClose={preview.close} />
        </View>
      ) : null}
    </>
  );
}
