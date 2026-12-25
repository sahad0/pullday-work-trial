export const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'owned', label: 'Owned' },
  { key: 'missing', label: 'Missing' },
] as const;

// `params` is what the server needs to sort this way.
export const SORTS = [
  { key: 'newest', label: 'Newest acquired', params: { sort: 'acquired', order: 'desc' } },
  { key: 'name', label: 'Name A–Z', params: { sort: 'title', order: 'asc' } },
  { key: 'price', label: 'Price high to low', params: { sort: 'price', order: 'desc' } },
  { key: 'grade', label: 'Grade high to low', params: { sort: 'grade', order: 'desc' } },
  { key: 'rarity', label: 'Rarity', params: { sort: 'rarity', order: 'desc' } },
] as const;

// What a screen reader says for the element with the test ID of the count. The screen itself shows less.
export const ownedCountLabel = (counts?: Counts) =>
  counts && `${counts.owned} / ${counts.total} owned`;

export type Counts = { owned: number; total: number };
export type Filter = (typeof FILTERS)[number]['key'];
export type SortOption = (typeof SORTS)[number];
export type Sort = SortOption['key'];
