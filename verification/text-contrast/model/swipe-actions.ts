import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'swipe-actions/swipe-actions.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'SwipeActions', {
      children: [
        part(FILE, 'SwipeActionsContent'),
        // The band of a full swipe is a span of its action. It takes the color of the action and holds no text.
        part(FILE, 'SwipeActionsGroup', { children: [part(FILE, 'SwipeAction')] }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the content of a row turns the color of its text',
    file: FILE,
    find: 'bg-background select-none',
    replace: 'bg-foreground select-none',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'e640e8be9bc5', commit: 'f9e2487' };
