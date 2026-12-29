import type { ServerCard } from '@/api/types';
import { formatCardName, formatSetName, formatVariety } from '@/utils/format';

type StoryCard = Pick<
  ServerCard,
  'story' | 'cardName' | 'setName' | 'variety' | 'grader' | 'grade'
>;

// The story of a card in two parts. Every story ends with the sentence that says the most, so that one is the
// large text. The names in it are in capitals, as on the label, and get their normal letters.
// Not cut at every full stop: "MONKEY D. LUFFY" has one too.
export function splitStory({ story, cardName, setName, variety, grader, grade }: StoryCard) {
  // A function and not a text: replace() reads a "$" in a text as a command.
  let text = story
    .replace(cardName, () => formatCardName(cardName))
    .replace(setName, () => formatSetName(setName))
    .replace(`graded ${grader} ${grade}`, `graded ${grade}`)
    .replace('Only 1 copies exist', 'Only 1 copy exists');
  if (variety)
    text = text.replace(`the ${variety} version`, () => `the ${formatVariety(variety)} version`);

  const cut = text.lastIndexOf('. ') + 1; // 0 for a story of one sentence
  return { best: text.slice(cut).trim(), rest: text.slice(0, cut) };
}
