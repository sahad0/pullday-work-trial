export const light = {
  background: '#FCF5EA',
  surface: '#FDF8F2',
  surfaceMuted: '#F0E6DC',
  textPrimary: '#1F1135',
  textSecondary: '#5C5269',
  textFaded: '#776C7D', // a word that is not chosen, or a hint. 4.6:1 on the background
  textOnPrimary: '#FFFFFF',
  primary: '#5925D2',
  primaryEdge: '#381A7E',
  primarySoft: '#E1CFFA',
  accent: '#FFD24E',
  accentEdge: '#D9A012',
  accentSoft: '#FFEBB3',
  onAccent: '#1F1135',
  flame: '#FFAB33',
  flameCore: '#FEEA92',
  cream: '#FFFEFA',
  creamEdge: '#CDB389',
  creamTint: '#F7EBD6',
  orange: '#FF7A26',
  orangeEdge: '#BF4A0A',
  orangeTint: '#FF934D',
  softShadow: 'rgba(42, 18, 99, 0.3)',
  deepShadow: 'rgba(25, 6, 80, 0.55)', // of a card that lies on a poster
  scrim: 'rgba(31, 17, 53, 0.55)',
  violet: '#A98AF0',
  success: '#0A7337',
  danger: '#B4162C',
  dangerSoft: '#FCD9DA',
  border: '#EBDCC8',
  borderEdge: '#DCCAB2',
  field: '#EFE5FC',
  peach: '#FED4C2',
  mint: '#D7EEDF',
  lavender: '#E8DBFA',
  primaryTint: '#6B38E3',
  accentTint: '#F7BE35',
  gloveShade: '#CDD2DE',
};

// Giant words that are not chosen, or of a card the user does not have. Only for giant text: it is 3.3:1.
export const FADED = 0.5;

export type Palette = typeof light;
export type ColorName = keyof Palette;
