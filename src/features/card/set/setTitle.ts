// "rarest of 5", for a card with fewer copies than every other card of its set.
export function setTitle(population: number, others: { population: number }[]) {
  if (others.length === 0) return 'the only one';
  const isRarest = others.every((other) => population < other.population);
  return `${isRarest ? 'rarest' : 'one'} of ${others.length + 1}`;
}
