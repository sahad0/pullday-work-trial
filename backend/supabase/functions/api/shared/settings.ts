import process from 'node:process';

export const RARITIES = ['common', 'rare', 'holo'] as const;
export type Rarity = (typeof RARITIES)[number];

export const CARDS_PER_DAY = 8;
export const DIRECTIONS = { left: 'common', right: 'rare', up: 'holo' } as const;
export const OFFLINE_WINDOW_DAYS = 2;
export const TRAVEL_GRACE_HOURS = 48;
export const SESSION_DAYS = 30;

export const DEBUG_TOOLS = process.env.DEBUG_TOOLS === '1';
export const DECK_SECRET = requireEnv('DECK_SECRET');

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}
