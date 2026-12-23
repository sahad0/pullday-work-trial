// TEMPORARY. A stand-in for the real server while the screens are built: same shapes as
// backend/API.md, but the data comes from the phone. The hand-in build uses the hosted server,
// and this file is deleted then. Only the query hooks may import it.
import cardsData from '@/data/cards.json';
import { OWNED_300 } from '@/data/owned';
import { getUser } from '@/features/auth/session';
import { CARDS_PER_DAY, pickDailyCards } from '@/utils/daily';
import { addDays, dayKey } from '@/utils/day';
import { storage } from '@/utils/storage';

import type { Card, CompleteRequest } from './contract';
import { ApiError } from './errors';
import type { ServerCard, ServerCollection, ServerCompleteResponse, ServerDaily, ServerMe } from './types';

const DELAY_MS = 300;
const DAY_MS = 24 * 60 * 60 * 1000;
// The small images made by backend/scripts/images.mjs. The originals are up to 4 MB each.
const IMAGES = 'https://hufoygzgcupmvtczgucs.supabase.co/storage/v1/object/public/cards';

const cards = cardsData as Card[];

type LocalState = {
  finished: { day: string; cardId: string | null }[];
  owned: ServerCollection['items']; // newest first
  offsetDays: number;
};

// How many days in a row each test account has finished, and how long ago the last one was.
const SEEDS: Record<string, { count: number; lastDaysAgo: number }> = {
  'new@pullday.test': { count: 0, lastDaysAgo: 0 },
  'today@pullday.test': { count: 12, lastDaysAgo: 1 },
  'done@pullday.test': { count: 30, lastDaysAgo: 0 },
  'missed@pullday.test': { count: 40, lastDaysAgo: 2 },
  'collector@pullday.test': { count: 0, lastDaysAgo: 0 },
};

function seedState(email: string): LocalState {
  const today = dayKey(new Date());
  const { count, lastDaysAgo } = SEEDS[email] ?? { count: 0, lastDaysAgo: 0 };
  const finished = Array.from({ length: count }, (_, i) => ({
    day: addDays(today, -lastDaysAgo - i),
    cardId: cards[i * 37].id,
  }));
  const owned =
    email === 'collector@pullday.test'
      ? OWNED_300.map((cardId) => ({ cardId, acquiredDay: today }))
      : finished.map(({ day, cardId }) => ({ cardId, acquiredDay: day }));
  return { finished, owned, offsetDays: 0 };
}

const stateKey = (email: string) => `localServer:${email}`;

// Like the real server, signing in puts a test account back to its starting state.
export function resetSeedAccount(email: string) {
  if (email in SEEDS) storage.remove(stateKey(email));
}

async function openAccount() {
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
  const user = getUser();
  if (!user) throw new ApiError('unauthorized', 'Sign in again.', 401);

  const key = stateKey(user.email);
  let state = storage.getJson<LocalState>(key);
  if (!state) {
    state = seedState(user.email);
    storage.setJson(key, state);
  }
  const now = new Date(Date.now() + state.offsetDays * DAY_MS);
  return { user, key, state, today: dayKey(now), serverTime: now.toISOString() };
}

function toServerCard(card: Card): ServerCard {
  return {
    ...card,
    thumbUrl: `${IMAGES}/thumb/${card.id}.webp`,
    largeUrl: `${IMAGES}/large/${card.id}.webp`,
    placeholder: null,
    imageOk: true,
  };
}

function findCard(id: string | null): ServerCard | null {
  const card = cards.find((c) => c.id === id);
  return card ? toServerCard(card) : null;
}

const deckFor = (day: string) => pickDailyCards(day, cards).map(toServerCard);

// Days in a row, ending today or yesterday.
function currentStreak(finished: LocalState['finished'], today: string): number {
  const days = new Set(finished.map((f) => f.day));
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

function bestStreak(finished: LocalState['finished']): number {
  return Math.max(0, ...finished.map((f) => currentStreak(finished, f.day)));
}

export async function getMe(): Promise<ServerMe> {
  const { user, state, today, serverTime } = await openAccount();
  const days = state.finished.map((f) => f.day).sort();
  return {
    ...user,
    streak: currentStreak(state.finished, today),
    bestStreak: bestStreak(state.finished),
    lastCompletedDay: days.at(-1) ?? null,
    today,
    todayCompleted: days.includes(today),
    serverTime,
    debugOffsetDays: state.offsetDays,
  };
}

export async function getDaily(): Promise<ServerDaily> {
  const { state, today, serverTime } = await openAccount();
  const finish = state.finished.find((f) => f.day === today);
  const tomorrow = addDays(today, 1);
  return {
    day: today,
    cards: deckFor(today),
    completed: finish !== undefined,
    reward: finish ? findCard(finish.cardId) : null,
    next: { day: tomorrow, cards: deckFor(tomorrow) },
    config: {
      cardsPerDay: CARDS_PER_DAY,
      rarities: ['common', 'rare', 'holo'],
      directions: { left: 'common', right: 'rare', up: 'holo' },
    },
    serverTime,
  };
}

export async function getCollection(): Promise<ServerCollection> {
  const { state } = await openAccount();
  return { cardIds: state.owned.map((item) => item.cardId), items: state.owned };
}

export async function completeDaily({ day }: CompleteRequest): Promise<ServerCompleteResponse> {
  const { key, state, today } = await openAccount();
  const earlier = state.finished.find((f) => f.day === day);
  if (earlier) {
    return {
      reward: findCard(earlier.cardId),
      streak: currentStreak(state.finished, today),
      alreadyCompleted: true,
    };
  }

  const ownedIds = new Set(state.owned.map((item) => item.cardId));
  const missing = cards.filter((card) => !ownedIds.has(card.id));
  const cardId = pickDailyCards(`reward:${day}`, missing)[0]?.id ?? null;
  const finished = [{ day, cardId }, ...state.finished];
  const owned = cardId ? [{ cardId, acquiredDay: day }, ...state.owned] : state.owned;
  storage.setJson(key, { ...state, finished, owned });

  return { reward: findCard(cardId), streak: currentStreak(finished, today), alreadyCompleted: false };
}

// ---- Card details ----

export async function getCard(id: string): Promise<ServerCard> {
  await openAccount();
  const card = findCard(id);
  if (!card) throw new ApiError('card_not_found', 'No card has this id.', 404);
  return card;
}
