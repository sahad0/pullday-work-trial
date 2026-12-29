// What our server returns on top of contract.ts. See backend/API.md.
import type { Card, CompleteResponse, DailyChallenge, Me, Rarity } from './contract';

export interface ServerCard extends Card {
  thumbUrl: string | null;
  largeUrl: string | null;
  placeholder: string | null; // ThumbHash
  imageOk: boolean;
}

export interface ServerMe extends Me {
  bestStreak: number;
  today: string;
  todayCompleted: boolean;
  debugOffsetDays: number;
  onboarded: boolean; // finished or skipped the introduction
}

export interface ServerDaily extends DailyChallenge {
  cards: ServerCard[];
  reward: ServerCard | null;
  config: {
    cardsPerDay: number;
    rarities: Rarity[];
    directions: { left: Rarity; right: Rarity; up: Rarity };
  };
  serverTime: string;
}

export interface ServerCollection {
  cardIds: string[];
  items: { cardId: string; acquiredDay: string }[]; // newest first
}

export type WonCard = ServerCollection['items'][number];

export interface ServerCompleteResponse extends Omit<CompleteResponse, 'reward'> {
  reward: ServerCard | null; // null when the user already owns every card
}

// ---- Binder and card details ----

// One row of GET /cards?view=tile
export type ServerTile = Pick<ServerCard, 'id' | 'cardName' | 'rarity' | 'thumbUrl'> & {
  owned: boolean;
};

// GET /cards/:id. An older server does not send the last two, so the page must do without them.
export interface ServerCardPage extends ServerCard {
  compared?: { cards: number; sameRarity: number; moreCopies: number }; // how many of all cards
  setCards?: ServerSetCard[]; // the other cards of its set
}

export type ServerSetCard = Pick<
  ServerCard,
  'id' | 'cardName' | 'rarity' | 'thumbUrl' | 'priceCents' | 'population'
>;

export interface ServerTilePage {
  items: ServerTile[];
  nextCursor: string | null; // null on the last page
  counts: { matching: number; owned: number; total: number };
}
