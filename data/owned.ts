import cards from './cards.json';

// demo user: owns every sixth card, 300 in total
export const OWNED_300: string[] = (cards as { id: string }[])
  .map((c) => c.id)
  .filter((id) => Number(id.slice(2)) % 6 === 1)
  .slice(0, 300);
