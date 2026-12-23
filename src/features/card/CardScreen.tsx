import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/api/errors';
import { BlankCard } from '@/components/BlankCard';
import { Icon } from '@/components/Icon';
import { StateView } from '@/components/StateView';
import { MIN_TOUCH, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { CardDetails } from './CardDetails';
import { CardSummary } from './CardSummary';
import { useCard } from './useCard';

const SIDE = scale(20);

const openBinder = () => router.dismissTo('/collection');
const goBack = () => (router.canGoBack() ? router.back() : openBinder());

export default function CardScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { card, request } = useCard(id);

  const contentWidth = width - SIDE * 2;

  const failed = request.isError || request.isPaused;
  const notFound = request.error instanceof ApiError && request.error.status === 404;
  const retry = { label: 'Retry', onPress: () => request.refetch(), loading: request.isFetching };

  let content = (
    <View accessible accessibilityLabel="Loading the card" style={{ paddingLeft: contentWidth * 0.08 }}>
      <BlankCard width={contentWidth * 0.425} />
    </View>
  );
  if (card) {
    content = (
      <>
        <CardSummary card={card} width={contentWidth} />
        <CardDetails details={card} width={contentWidth} />
      </>
    );
  } else if (notFound) {
    content = (
      <StateView
        title="Card not found."
        message="This card is not in the catalogue."
        action={{ label: 'Go to my binder', onPress: openBinder }}
      />
    );
  } else if (failed) {
    content = (
      <StateView title="This card didn't load." message="Check your internet and try again." action={retry} />
    );
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.background }}>
      {/* The design has only a back arrow, level with the top of the picture. */}
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        testID={`card-details-${id}`}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: SIDE,
          paddingBottom: insets.bottom + spacing.xl,
        }}
      >
        <BackButton />
        <View style={{ flexGrow: 1, gap: scale(10) }}>{content}</View>
      </ScrollView>
    </View>
  );
}

function BackButton() {
  const theme = useTheme();

  return (
    <Pressable
      testID="card-back"
      onPress={goBack}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={({ pressed }) => ({
        zIndex: 1, // The picture starts beside the arrow, so it must not cover the touch area.
        width: MIN_TOUCH,
        height: MIN_TOUCH,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: -spacing.md,
        marginBottom: -spacing.lg,
        borderRadius: MIN_TOUCH,
        backgroundColor: pressed ? theme.surfaceMuted : undefined,
      })}
    >
      <Icon name="arrowLeft" size={22} strokeWidth={2.2} />
    </Pressable>
  );
}
