import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'number-field/number-field.ts';

// The group draws the surface: `dark:bg-input/30` over the container. The number, the buttons and the
// addons of an input group sit on it. The scrub area is beside the group and draws no text color. Its
// cursor is moved to the body during a drag, so it can be over any surface of the page.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'NumberInputGroup', {
      slot: 'number-input-group',
      children: [
        part(FILE, 'NumberInputControl'),
        part(FILE, 'NumberInputDecrement'),
        part(FILE, 'NumberInputIncrement'),
        part('input-group/input-group.ts', 'InputGroupAddon', { children: [part('input-group/input-group.ts', 'InputGroupText'), part('kbd/kbd.ts', 'Kbd')] }),
      ],
    }),
    on: ANYWHERE,
  },
  { ...part(FILE, 'NumberInputScrubAreaCursor'), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the placeholder of the number at 70% opacity',
    file: FILE,
    find: 'flex-1 tabular-nums',
    replace: 'flex-1 placeholder:text-muted-foreground/70 tabular-nums',
    expect: 'NEW',
  },
  {
    name: 'the cursor of the scrub area takes the color of the page',
    file: FILE,
    find: 'z-50 -m-2 text-foreground',
    replace: 'z-50 -m-2 text-background',
    expect: 'NEW',
  },
  {
    name: 'the group names a background that is not a theme token',
    file: FILE,
    find: 'dark:bg-input/30',
    replace: 'dark:bg-surface',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '6db89f938562', commit: '104b929e' };
