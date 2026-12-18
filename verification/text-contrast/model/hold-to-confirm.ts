import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'hold-to-confirm/hold-to-confirm.ts';

// The fill is one flat layer over the background of the button, and it grows from the start edge. At 0
// percent the label is on the background alone, at 100 percent all of it is on the fill, and at 50
// percent each half is on one of the two. So the fill is written as a part inside the button: it has
// no text of its own, and the label it takes from the button is the one the browser draws over it.
// The one that says it was confirmed is a Button, which model/button.ts covers: it is disabled, and
// keeps its full opacity.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'HoldToConfirm', { member: 'triggerClasses', children: [part(FILE, 'HoldToConfirmProgress')] }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the label of a destructive button stays red while the fill is under it',
    file: FILE,
    find: 'overflow-hidden data-holding:text-foreground',
    replace: 'overflow-hidden',
    expect: 'NEW',
  },
  {
    name: 'the fill of a secondary or outline button is drawn at 60% of the color of the label on it',
    file: FILE,
    find: 'group-data-holding/button:bg-foreground/15',
    replace: 'group-data-holding/button:bg-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'the fill takes a color that is not a theme token',
    file: FILE,
    find: 'group-data-holding/button:bg-destructive/35',
    replace: 'group-data-holding/button:bg-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '53e98f2c7a3e', commit: 'f9e24875' };
