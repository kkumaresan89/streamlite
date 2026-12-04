import type { SeedData } from './types.ts';

export const seedData: SeedData = {
  movies: [
    {
      id: 'the-harbor-line',
      type: 'movie',
      name: 'The Harbor Line',
      year: 2019,
      rating: 'PG-13',
      genres: ['Drama'],
      description: 'A ferry captain has one last crossing before the route is shut down for good.',
      runtimeMin: 104,
      popularity: 88,
      addedAt: '2026-10-02',
      artColor: '#2b6cb0',
    },
  ],
  series: [],
};
