import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'dialog/dialog.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'DialogContent', {
      children: [
        part(FILE, 'DialogDescription'),
        // The demos put buttons in the tinted footer, so buttons are measured there too.
        // It also draws a Close button of its own when asked.
        part(FILE, 'DialogFooter', {
          children: [BUTTON, part(FILE, 'DialogFooter', { member: 'closeClasses' })],
        }),
        // The built-in close button. It holds an icon, measured here as if it were text.
        part(FILE, 'DialogContent', { member: 'closeClasses' }),
      ],
    }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  {
    file: FILE,
    cls: 'DialogBackdrop',
    member: 'classes',
    why: 'the dim layer behind an opaque dialog',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'DialogDescription text at 80% opacity',
    file: FILE,
    find: "'text-sm text-muted-foreground *:[a]:underline",
    replace: "'text-sm text-muted-foreground/80 *:[a]:underline",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '381c6129c0c2', commit: '6862f77' };
