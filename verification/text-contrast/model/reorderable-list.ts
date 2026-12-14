import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'reorderable-list/reorderable-list.ts';

export const roots: readonly Root[] = [
  { ...part(FILE, 'ReorderableList', { children: [part(FILE, 'ReorderableItem', { children: [part(FILE, 'ReorderableHandle')] })] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the handle of an item that is up draws its icon in the color behind it',
    file: FILE,
    find: 'in-data-lifted:text-foreground',
    replace: 'in-data-lifted:text-muted',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '9cbdabef9ad8', commit: '826afec' };
