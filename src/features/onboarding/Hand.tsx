import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

// 0,0 of the drawing is the middle of the fingertip. The box starts this far to the left and above it.
const BOX = { left: 52, top: 18, width: 126, height: 158 };
const SIZE = 0.95;
const RING = 25;

const HAND =
  'M-12 55C-9 42 -15 20 -15 1C-15 -8 -8 -14 0 -14C9 -14 14 -7 15 2C16.3 14 18 26 18 38C29 32 40 39 40 50C49 46 57 54 57 65C65 66 70 73 69 82C68 95 54 102 48 112H8C-2 101 -25 88 -38 70C-43 63 -47 56 -47 49C-47 41 -41 36 -33 36C-22 36 -17 46 -12 55Z';
const HAND_SHADE =
  'M-13 -7C-17 6 -9 36 -12 55C-9 60 -3 56 -2 47C0 28 -9 10 -13 -7ZM-45 42C-49 52 -43 63 -38 70C-25 88 -2 101 8 112H17C6 99 -18 86 -31 68C-38 58 -41 51 -45 42Z';
const BETWEEN_FINGERS = 'M18 38C18 45 19 51 18 57M40 50C40 58 39 64 37 69M57 65C57 71 55 76 53 80';
const CUFF =
  'M28 103C42 103 62 106 62 119C62 131 46 135 28 135C10 135 -6 131 -6 119C-6 106 14 103 28 103Z';
const CUFF_SHADE =
  'M-6 117C-6 131 10 135 28 135C46 135 62 131 62 117C58 125 44 128 28 128C12 128 -2 125 -6 117Z';

// A white glove that points, with a pale ring where its fingertip touches the card.
export function Hand() {
  const theme = useTheme();
  const { left, top, width, height } = BOX;
  const line = {
    fill: 'none',
    stroke: theme.textPrimary,
    strokeWidth: 5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;

  // The outline is drawn twice, a little apart, so it is thicker on the left and at the bottom.
  const part = (shape: string, shade: string) => (
    <>
      <Path d={shape} {...line} transform="translate(-1.2 1.2)" />
      <Path d={shape} fill={theme.textOnPrimary} />
      <Path d={shade} fill={theme.gloveShade} />
      <Path d={shape} {...line} />
    </>
  );

  return (
    <>
      <View
        style={{
          position: 'absolute',
          left: -RING,
          top: -RING,
          width: RING * 2,
          height: RING * 2,
          borderRadius: RING,
          backgroundColor: theme.textOnPrimary,
          opacity: 0.35,
        }}
      />
      <Svg
        width={width * SIZE}
        height={height * SIZE}
        viewBox={`${-left} ${-top} ${width} ${height}`}
        style={{ position: 'absolute', left: -left * SIZE, top: -top * SIZE }}
      >
        {part(HAND, HAND_SHADE)}
        <Path d={BETWEEN_FINGERS} {...line} />
        {part(CUFF, CUFF_SHADE)}
      </Svg>
    </>
  );
}
