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
    find: 'py-1.5 text-sm font-medium text-muted-foreground select-none',
    replace: 'py-1.5 text-sm font-medium text-muted-foreground/50 select-none',
    expect: 'NEW',
  },
  {
    name: 'InputGroupText names a text color that is not a theme token',
    file: FILE,
    find: '"flex items-center gap-2 text-sm text-muted-foreground [&_svg]:pointer-events-none',
    replace: '"flex items-center gap-2 text-sm text-brand [&_svg]:pointer-events-none',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the InputGroupInput placeholder at 70% opacity',
    file: FILE,
    find: 'file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring',
    replace: 'file:text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'b45f90fa77f9', commit: '677ce6d' };
