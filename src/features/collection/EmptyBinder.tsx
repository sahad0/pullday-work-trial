import { router } from 'expo-router';

import { StateView } from '@/components/StateView';

import type { Filter } from './binder';

type Props = { query: string; filter: Filter; onClearSearch: () => void };

const PLACES: Record<Filter, string> = {
  all: '',
  owned: ' in the cards you own',
  missing: ' in the cards you are missing',
};

export function EmptyBinder({ query, filter, onClearSearch }: Props) {
  if (query.trim()) {
    return (
      <StateView
        title="No matching cards."
        message={`Nothing matches “${query.trim()}”${PLACES[filter]}.`}
        action={{ label: 'Clear search', onPress: onClearSearch }}
      />
    );
  }
  if (filter === 'missing') {
    return <StateView title="Binder complete." message="You own every card." />;
  }
  return (
    <StateView
      title={'Your binder\nstarts here.'}
      action={{ label: 'Start daily pull', icon: 'next', onPress: () => router.navigate('/challenge') }}
    />
  );
}
