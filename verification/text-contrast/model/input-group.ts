import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'input-group/input-group.ts';

// The group draws the surface: `dark:bg-input/30` over the container. Its field and its addons
// sit on it, and an addon holds text, keys and buttons, which inherit the addon's muted text.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'InputGroup', {
      // ui-sdk's InputGroup sets it. input-group.verify.spec.ts asserts it on the rendered element.
      slot: 'input-group',
      children: [
        part(FILE, 'InputGroupInput'),
        part(FILE, 'InputGroupTextarea'),
        part(FILE, 'InputGroupAddon', {
          children: [part(FILE, 'InputGroupText'), part(FILE, 'InputGroupButton'), part('kbd/kbd.ts', 'Kbd')],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'InputGroupAddon text at 50% opacity',
    file: FILE,
    find: 'text-muted-foreground h-auto',
    replace: 'text-muted-foreground/50 h-auto',
    expect: 'NEW',
  },
  {
    name: 'InputGroupText names a text color that is not a theme token',
    file: FILE,
    find: 'text-muted-foreground gap-2',
    replace: 'text-brand gap-2',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the InputGroupInput placeholder at 70% opacity',
    file: FILE,
    find: 'bg-transparent shadow-none',
    replace: 'bg-transparent placeholder:text-muted-foreground/70 shadow-none',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '68f3e1e483c5', commit: 'f9e24875' };
