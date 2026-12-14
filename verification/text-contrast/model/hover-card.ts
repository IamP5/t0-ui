import { PAGE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'hover-card/hover-card.ts';

export const roots: readonly Root[] = [{ ...part(FILE, 'HoverCardContent'), on: [PAGE] }];

export const mutations: readonly Mutation[] = [
  {
    name: 'HoverCardContent text at 50% opacity',
    file: FILE,
    find: 'text-popover-foreground',
    replace: 'text-popover-foreground/50',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'ad7288f0836e', commit: '55511186' };
