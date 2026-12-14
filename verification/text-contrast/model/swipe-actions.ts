import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'swipe-actions/swipe-actions.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'SwipeActions', {
      children: [
        part(FILE, 'SwipeActionsContent'),
        // The band of a full swipe is the `::before` of its action. It takes the color of the action and holds no text.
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

export const confirmed: Confirmed = { fingerprint: 'c9736e4e24ae', commit: '78aae6a' };
