import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'message-scroller/message-scroller.ts';

// Only the jump button draws a color. The rows hold what the app puts in them.
export const roots: readonly Root[] = [{ ...part(FILE, 'MessageScrollerButton'), on: ANYWHERE }];

export const mutations: readonly Mutation[] = [
  {
    name: 'the MessageScrollerButton draws its icon and label at half opacity',
    file: FILE,
    find: 'border-border bg-background text-foreground ',
    replace: 'border-border bg-background text-muted-foreground/50 ',
    expect: 'NEW',
  },
  {
    name: 'the MessageScrollerButton names a hover text color that is not a theme token',
    file: FILE,
    find: 'hover:bg-muted hover:text-foreground',
    replace: 'hover:bg-muted hover:text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '693f80cc4762', commit: '78aae6ae' };
