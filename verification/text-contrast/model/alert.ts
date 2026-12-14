import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'alert/alert.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Alert', {
      children: [
        part(FILE, 'AlertTitle'),
        part(FILE, 'AlertDescription'),
        // The lab puts a button in the action, so buttons are measured on the alert too.
        part(FILE, 'AlertAction', { children: [BUTTON] }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the destructive Alert draws its description at 60% opacity',
    file: FILE,
    find: '*:data-[slot=alert-description]:text-destructive/90',
    replace: '*:data-[slot=alert-description]:text-destructive/60',
    expect: 'NEW',
  },
  {
    name: 'AlertDescription text at 70% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/70',
    expect: 'NEW',
  },
  {
    name: 'the default Alert names a text color that is not a theme token',
    file: FILE,
    find: "default: 'bg-card text-card-foreground'",
    replace: "default: 'bg-card text-brand'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '5d5283307fa7', commit: '55511186' };
