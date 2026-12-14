import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'expanding-search/expanding-search.ts';

export const roots: readonly Root[] = [
  { ...part(FILE, 'ExpandingSearch', { children: [part(FILE, 'ExpandingSearchTrigger'), part(FILE, 'ExpandingSearchInput')] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the icon of an open ExpandingSearch at 70% opacity',
    file: FILE,
    find: 'inert:text-muted-foreground',
    replace: 'inert:text-muted-foreground/70',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '15c52f065450', commit: '826afece' };
