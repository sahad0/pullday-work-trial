export const queryKeys = {
  me: ['me'],
  allDaily: ['daily'], // every day, to change or refresh them together
  daily: (day: string) => ['daily', day],
  collection: ['collection'],
  // Binder and card details
  binder: ['binder'], // every list of the binder, to refresh them together
  binderList: (list: { q: string; filter: string; sort: string }) => ['binder', list],
  card: (id: string) => ['card', id],
};
