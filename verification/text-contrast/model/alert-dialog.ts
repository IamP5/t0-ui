import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'alert-dialog/alert-dialog.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'AlertDialogContent', {
      children: [
        part(FILE, 'AlertDialogHeader', {
          children: [
            // The media box holds an icon, measured here as if it were text.
            part(FILE, 'AlertDialogMedia'),
            part(FILE, 'AlertDialogTitle'),
            part(FILE, 'AlertDialogDescription'),
          ],
        }),
        // The answers are Buttons in the tinted footer, so buttons are measured there too.
        part(FILE, 'AlertDialogFooter', { children: [BUTTON] }),
      ],
    }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  {
    file: FILE,
    cls: 'AlertDialogBackdrop',
    member: 'classes',
    why: 'the dim layer behind an opaque dialog',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'AlertDialogDescription text at 80% opacity',
    file: FILE,
    find: "'text-sm text-balance text-muted-foreground md:text-pretty",
    replace: "'text-sm text-balance text-muted-foreground/80 md:text-pretty",
    expect: 'NEW',
  },
  {
    name: 'AlertDialogContent names a text color that is not a theme token',
    file: FILE,
    find: 'bg-popover p-4 text-popover-foreground ring-1',
    replace: 'bg-popover p-4 text-brand ring-1',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'b88bf1cd5402', commit: 'cb0b52d' };
