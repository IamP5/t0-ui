import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'password-field/password-field.ts';

// The root draws the surface, as an input group does: `dark:bg-input/30` over the container. The
// password, the button and an addon of an input group sit on it.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'PasswordInput', {
      slot: 'password-input',
      children: [
        part(FILE, 'PasswordInputControl'),
        part(FILE, 'PasswordInputToggle'),
        part('input-group/input-group.ts', 'InputGroupAddon', { children: [part('input-group/input-group.ts', 'InputGroupText'), part('kbd/kbd.ts', 'Kbd')] }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the placeholder of the password at 70% opacity',
    file: FILE,
    find: 'flex-1 not-last:pe-1.5',
    replace: 'flex-1 placeholder:text-muted-foreground/70 not-last:pe-1.5',
    expect: 'NEW',
  },
  {
    name: 'the box names a background that is not a theme token',
    file: FILE,
    find: 'dark:bg-input/30',
    replace: 'dark:bg-surface',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '81f4bed5f9fd', commit: 'f9e24875' };
