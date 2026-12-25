import { useState } from 'react';
import { TextInput, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { fontFamily, spacing, useTheme } from '@/theme';
import { formatCount } from '@/utils/format';
import { GIANT_SPACING, giantWidth } from '@/utils/giantText';
import { DESIGN_WIDTH } from '@/utils/scale';

import type { Filter } from './binder';

const HINT = 'search';
const SMALLEST = 40; // Longer text moves to the side.
const SIDE = 34; // room for the cursor
const HEIGHT = 128;
const LINE = 0.95; // The cursor is as high as a line: a little more than the letters.
const WHERE: Record<Filter, string> = { all: '', owned: ' you own', missing: ' you are missing' };

type Props = {
  text: string;
  onChangeText: (text: string) => void;
  filter: Filter;
  matching?: number; // undefined while the search runs
};

// What the user types is the title of the page. It starts as large as the hint, and only
// gets smaller to stay on the screen.
export function SearchTitle({ text, onChangeText, filter, matching }: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const unit = width / DESIGN_WIDTH;
  const [focused, setFocused] = useState(false);
  const widest = Math.max(giantWidth(HINT), giantWidth(text));
  const size = Math.max(SMALLEST * unit, (width - spacing.xl * 2 - SIDE) / widest);

  let result = ' ';
  if (text.trim() && matching !== undefined)
    result = `${formatCount(matching)} ${matching === 1 ? 'card' : 'cards'}${WHERE[filter]}`;

  return (
    <View>
      <TextInput
        testID="binder-search"
        autoFocus
        value={text}
        caretHidden={text === ''}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChangeText={onChangeText}
        placeholder={HINT}
        placeholderTextColor={theme.textFaded}
        accessibilityLabel="Search by card or set name"
        cursorColor={theme.primary}
        selectionColor={theme.primarySoft}
        returnKeyType="search"
        maxLength={100} // The server refuses a longer search.
        autoCorrect={false}
        autoCapitalize="none"
        allowFontScaling={false}
        style={{
          height: HEIGHT * unit,
          padding: 0,
          includeFontPadding: false,
          textAlignVertical: 'center',
          fontFamily: fontFamily.extraBold,
          fontSize: size,
          lineHeight: LINE * size,
          letterSpacing: GIANT_SPACING * size,
          color: theme.textPrimary,
        }}
      />
      {focused && text === '' ? (
        // Android draws the cursor of an empty field much higher than the letters, so this one is ours.
        <View
          style={{
            position: 'absolute',
            top: (HEIGHT * unit - LINE * size) / 2,
            width: 2,
            height: LINE * size,
            backgroundColor: theme.primary,
          }}
        />
      ) : null}
      <AppText variant="heading" accessibilityLiveRegion="polite">
        {result}
      </AppText>
    </View>
  );
}
