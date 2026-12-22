export const light = {
  background: '#FCF5EA',
  surface: '#FDF8F2',
  surfaceMuted: '#F0E6DC',
  textPrimary: '#1F1135',
  textSecondary: '#5C5269',
  textOnPrimary: '#FFFFFF',
  primary: '#5925D2',
  primaryEdge: '#381A7E',
  primarySoft: '#E1CFFA',
  accent: '#FFD24E',
  accentEdge: '#D9A012',
  accentSoft: '#FFEBB3',
  onAccent: '#1F1135',
  deep: '#381A7E',
  violet: '#A98AF0',
  success: '#0A7337',
  danger: '#B4162C',
  dangerSoft: '#FCD9DA',
  border: '#EBDCC8',
  field: '#EFE5FC',
  peach: '#FED4C2',
  mint: '#D7EEDF',
  lavender: '#E8DBFA',
};

export type Palette = typeof light;
export type ColorName = keyof Palette;
