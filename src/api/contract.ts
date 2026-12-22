// all times are ISO 8601 strings. money is integer cents.
export type Rarity = 'common' | 'rare' | 'holo';

export interface Card {
  id: string; game: 'pokemon' | 'onepiece'; setName: string; cardName: string;
  cardNumber: string | null; year: number | null; variety: string | null;
  grader: string; certNumber: string; grade: number; rarity: Rarity;
  priceCents: number; population: number; story: string; imageUrl: string;
  priceHistory: { date: string; priceCents: number }[];
}

export interface Session { token: string; userId: string }

export interface Me {
  userId: string; email: string; timezone: string;   // IANA, e.g. "Asia/Kolkata"
  streak: number; lastCompletedDay: string | null;   // "YYYY-MM-DD" in the user's timezone
  serverTime: string;
}

export interface DailyChallenge {
  day: string;               // "YYYY-MM-DD" in the user's timezone
  cards: Card[];             // exactly 8
  completed: boolean;
}

export interface CompleteRequest {
  day: string;
  answers: { cardId: string; guess: Rarity }[];   // exactly 8, in order
  completedAt: string;       // device time when the 8th swipe happened
  requestId: string;         // client generated, unique per completion attempt
}

export interface CompleteResponse {
  reward: Card;              // the card granted for this day
  streak: number;
  alreadyCompleted: boolean; // true if this day was already completed before this request
}

export interface Api {
  signup(email: string, password: string, timezone: string): Promise<Session>; // POST /auth/signup
  login(email: string, password: string): Promise<Session>;                    // POST /auth/login
  me(): Promise<Me>;                                                           // GET  /me
  updateTimezone(timezone: string): Promise<Me>;                               // PUT  /me/timezone
  cards(params: { q?: string; sort?: 'name' | 'price' | 'grade' | 'year'; cursor?: string; limit?: number })
    : Promise<{ items: Card[]; nextCursor: string | null }>;                   // GET  /cards
  card(id: string): Promise<Card>;                                             // GET  /cards/:id
  collection(): Promise<{ cardIds: string[] }>;                                // GET  /collection
  daily(): Promise<DailyChallenge>;                                            // GET  /daily
  complete(req: CompleteRequest): Promise<CompleteResponse>;                   // POST /daily/complete
}
