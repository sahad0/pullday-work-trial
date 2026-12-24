import { getUser } from '@/features/auth/session';
import { storage, userKey } from '@/utils/storage';

import type { Filter } from './binder';
import { loadCollection } from './savedCollection';
import type { BinderPage } from './useBinder';

// The first page of each filter, as the server last sent it in the default order, so the binder also opens offline.
const keyFor = (userId: string, filter: Filter) => userKey(userId, `binder:${filter}`);

export const saveBinder = (userId: string, filter: Filter, page: BinderPage) =>
  storage.setJson(keyFor(userId, filter), page);

export function loadBinder(filter: Filter): BinderPage | undefined {
  const user = getUser();
  const page = user && storage.getJson<BinderPage>(keyFor(user.userId, filter));
  if (!page) return undefined;

  // A card can be won after the page was saved. The saved collection already has it.
  const won = new Set(loadCollection()?.map((card) => card.cardId));
  let items = page.items.map((card) => (won.has(card.id) ? { ...card, owned: true } : card));
  if (filter === 'missing') items = items.filter((card) => !card.owned);
  // An old empty page must not say "Win your first card" to someone who has one by now.
  if (items.length === 0) return undefined;
  // The owned list does not have a card that was won later, so its count is the cards it shows. When there are
  // more pages, only the first one is saved, and then the count is of all pages.
  const isWholeOwnedList = filter === 'owned' && !page.nextCursor;
  const owned = isWholeOwnedList ? items.length : Math.max(page.counts.owned, won.size);
  return { ...page, items, counts: { ...page.counts, owned } };
}
