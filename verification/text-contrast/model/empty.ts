import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'empty/empty.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Empty', {
      children: [
        part(FILE, 'EmptyHeader', {
          children: [
            part(FILE, 'EmptyMedia'),
            part(FILE, 'EmptyTitle'),
            part(FILE, 'EmptyDescription'),
          ],
        }),
        // The demo puts buttons in the content and one straight in the Empty.
        part(FILE, 'EmptyContent', { children: [BUTTON] }),
        BUTTON,
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a hovered link in EmptyDescription turns the accent color, as in shadcn',
    file: FILE,
    find: '[&>a:hover]:text-foreground',
    replace: '[&>a:hover]:text-primary',
    expect: 'NEW',
  },
  {
    name: 'EmptyDescription text at 70% opacity',
    file: FILE,
    find: "'text-sm leading-relaxed text-muted-foreground ",
    replace: "'text-sm leading-relaxed text-muted-foreground/70 ",
    expect: 'NEW',
  },
  {
    name: 'the icon EmptyMedia names a text color that is not a theme token',
    file: FILE,
    find: 'bg-muted text-foreground [&_svg',
    replace: 'bg-muted text-brand [&_svg',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'eae2d510231a', commit: 'c69aa1a' };
