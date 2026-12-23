const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}

export function formatGrade(grader: string, grade: number): string {
  return `${grader} ${Number.isInteger(grade) ? grade : grade.toFixed(1)}`;
}

// Names come in capitals. These parts are abbreviations and keep them.
const KEEP_CAPITALS = new Set(['EX', 'GX', 'LV', 'XY', 'VMAX', 'VSTAR', 'UNION', 'TM', 'SS', 'GL', 'FB', 'PP', 'AZ']);

// "OP11 HOP'S 1ST" becomes "OP11 Hop's 1st".
export function formatTitle(text: string): string {
  return text
    .replace(/[A-Z0-9][A-Z0-9']+/g, (word) => {
      if (/^\d+(ST|ND|RD|TH)$/.test(word)) return word.toLowerCase();
      if (KEEP_CAPITALS.has(word) || /\d/.test(word)) return word;
      return word[0] + word.slice(1).toLowerCase();
    })
    .replace(/\bPoke(mon)?\b/g, 'Poké$1');
}

// How a card is printed, not what it is called: full art, the two years later series, and the foils.
const PRINT_PREFIX = /^(FA|2Y)\//;
const PRINT_SUFFIX = /-(HOLO|HL\.|REV\.FOIL|REVERSE FOIL)$/;

// FA/BLACKSMITH           Blacksmith
// FA/MR. MIME GX          Mr. Mime GX
// HO-OH-REV.FOIL          Ho-Oh
// INFERNAPE LV.X-HOLO     Infernape LV.X
// PIKACHU/BATIK SHIRT     Pikachu/Batik Shirt
export function formatCardName(name: string): string {
  return formatTitle(name.replace(PRINT_PREFIX, '').replace(PRINT_SUFFIX, ''));
}

type StoryCard = { story: string; cardName: string; setName: string; variety: string | null };

// The story repeats the names in capitals.
export function formatStory({ story, cardName, setName, variety }: StoryCard): string {
  const text = story.replaceAll(setName, formatTitle(setName)).replaceAll(cardName, formatCardName(cardName));
  return variety ? text.replaceAll(variety, formatTitle(variety)) : text;
}
