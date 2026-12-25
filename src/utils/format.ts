export function formatGrade(grader: string, grade: number): string {
  return `${grader} ${Number.isInteger(grade) ? grade : grade.toFixed(1)}`;
}

// Names come in capitals. These parts are abbreviations and keep them.
const KEEP_CAPITALS = new Set([
  'EX',
  'GX',
  'LV',
  'XY',
  'VMAX',
  'VSTAR',
  'UNION',
  'TM',
  'SS',
  'GL',
  'FB',
  'PP',
  'AZ',
]);

// "OP11 HOP'S 1ST" becomes "OP11 Hop's 1st".
function formatTitle(text: string, isCode = (word: string) => KEEP_CAPITALS.has(word)): string {
  return text
    .replace(/[A-Z0-9][A-Z0-9']+/g, (word) => {
      if (/^\d+(ST|ND|RD|TH)$/.test(word)) return word.toLowerCase();
      if (isCode(word) || /\d/.test(word)) return word;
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

// The game before the name of a set. Not when it is part of the name itself, as in "Pokémon GO".
const GAME = /^(POKEMON|ONE PIECE) (?!(GO|CENTER|GAME|CARD GAME|RUMBLE|DAY)\b)/i;
// "SSP EN-SURGING SPARKS": the code of the set and its language.
const LANGUAGE_CODE = /\b[A-Z0-9]{3} (EN|IT)(?=-)/g;
const SET_CODES = new Set(['II', 'GO', 'POP', 'ROM', 'SVI']);

// The card labels write the sets in capitals. Words become normal words. Codes stay as they are: the
// lists above, and everything without a vowel, such as "SWSH".
//
// POKEMON EX SANDSTORM              EX Sandstorm
// POKEMON SSP EN-SURGING SPARKS     SSP EN-Surging Sparks
// ONE PIECE OP02-PARAMOUNT WAR      OP02-Paramount War
export function formatSetName(name: string): string {
  const short = name.replace(GAME, '');
  const codes = new Set((short.match(LANGUAGE_CODE) ?? []).flatMap((code) => code.split(' ')));
  return formatTitle(
    short,
    (word) =>
      KEEP_CAPITALS.has(word) || SET_CODES.has(word) || codes.has(word) || !/[AEIOUY]/.test(word),
  );
}

// "12,345"
export const formatCount = (count: number): string => count.toLocaleString('en-US');

// The word after a number of days.
export const formatDays = (count: number): string => (count === 1 ? 'day' : 'days');

// In whole dollars: "$253".
export function formatPrice(cents: number): string {
  return `$${formatCount(Math.round(cents / 100))}`;
}
