import { useMMKVString } from 'react-native-mmkv';

import { SORTS, type Sort } from './binder';

// Saved on the phone, so the sort sheet and the binder share it and it is remembered.
export function useSort() {
  const [saved, setSaved] = useMMKVString('binderSort');
  const sort = SORTS.find(({ key }) => key === saved) ?? SORTS[0];
  const setSort = (key: Sort) => setSaved(key);
  return { sort, setSort };
}
