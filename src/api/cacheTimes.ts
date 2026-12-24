// How long each answer of the server counts as fresh, and how long it stays in memory after its last use.
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const FRESH_FOR = {
  me: MINUTE, // The streak can change on another phone.
  binder: 30 * MINUTE, // The cards never change, and a new card marks the lists as old by itself.
  card: 24 * HOUR, // A card never changes.
  untilChanged: Infinity, // Only the app knows when: a new day, or a finished day.
};

export const KEPT_FOR = {
  search: 5 * MINUTE, // Every typed search is its own list, so they would pile up.
  binder: 30 * MINUTE, // As long as it is fresh, so changing the filter back asks nothing.
  card: 24 * HOUR, // As long as it is fresh, so opening a card again asks nothing.
};
