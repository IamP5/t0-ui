import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'drawer/drawer.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'DrawerContent', {
      children: [
        part(FILE, 'DrawerTitle'),
        part(FILE, 'DrawerDescription'),
        // The demos put buttons in the footer, which draws no surface of its own.
        BUTTON,
      ],
    }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  {
    file: FILE,
    cls: 'DrawerBackdrop',
    member: 'classes',
    why: 'the dim layer behind an opaque drawer',
  },
  {
    file: FILE,
    cls: 'DrawerHandle',
    member: 'classes',
    why: 'a grab bar: an empty button whose ::after draws the bar, with no text on or in it',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'DrawerDescription text at 60% opacity',
    file: FILE,
    find: "'text-sm text-balance text-muted-foreground'",
    replace: "'text-sm text-balance text-muted-foreground/60'",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'eaa297334c78', commit: 'e6b3f4b' };
