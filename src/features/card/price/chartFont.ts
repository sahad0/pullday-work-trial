import { FontHinting, Skia, type SkFont, type SkTypeface } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';

// Skia cannot read the fonts that are built into the app for Text, so the canvas gets the file itself. It is
// loaded once, and every chart after that has it at once.
const FILE = require('@expo-google-fonts/poppins/800ExtraBold/Poppins_800ExtraBold.ttf');
let loaded: SkTypeface | null = null;

export function useChartTypeface(): SkTypeface | null {
  const [typeface, setTypeface] = useState(loaded);

  useEffect(() => {
    if (typeface) return;
    const source = Image.resolveAssetSource(FILE);
    if (!source) return;
    let isGone = false;
    Skia.Data.fromURI(source.uri).then((data) => {
      loaded = Skia.Typeface.MakeFreeTypeFaceFromData(data);
      if (!isGone) setTypeface(loaded);
    });
    return () => {
      isGone = true;
    };
  }, [typeface]);

  return typeface;
}

// Without hinting: that rounds every letter to whole pixels, and then the space between them is uneven.
export function makeFont(typeface: SkTypeface, size: number) {
  const font = Skia.Font(typeface, size);
  font.setHinting(FontHinting.None);
  font.setSubpixel(true);
  font.setLinearMetrics(true);
  return font;
}

export type ChartLine = ReturnType<typeof makeLine>;

// One line of text with every letter in its place. Skia's own text has no space between the letters to set, and
// our large words are set tight. `spacing` is a part of the font size.
export function makeLine(font: SkFont, text: string, spacing: number) {
  const gap = font.getSize() * spacing;
  let x = 0;
  const places = font.getGlyphWidths(font.getGlyphIDs(text)).map((width) => {
    const place = Skia.RSXform(1, 0, x, 0);
    x += width + gap;
    return place;
  });
  return { blob: Skia.TextBlob.MakeFromRSXform(text, places, font), width: x - gap };
}
