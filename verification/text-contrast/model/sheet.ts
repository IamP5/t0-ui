import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'sheet/sheet.ts';

// The panel is `bg-popover text-popover-foreground`, the POPOVER container, and `model/button.ts`
// measures every Button there. So the buttons of a footer are not listed again. The shade of a sheet that
// opened a dialog is not measured: it lies behind that dialog, inert, as the page does.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'SheetContent', {
      children: [
        part(FILE, 'SheetTitle'),
        part(FILE, 'SheetDescription'),
        // The built-in close button. It holds an icon, measured here as if it were text.
        part(FILE, 'SheetContent', { member: 'closeClasses' }),
      ],
    }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  {
    file: FILE,
    cls: 'SheetBackdrop',
    member: 'classes',
    why: 'the dim layer behind an opaque sheet',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'SheetDescription text at 80% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/80',
    expect: 'NEW',
  },
  {
    name: 'SheetTitle text at 50% opacity',
    file: FILE,
    find: 'text-foreground',
    replace: 'text-foreground/50',
    expect: 'NEW',
  },
  {
    name: 'SheetContent names a text color that is not a theme token',
    file: FILE,
    find: 'text-popover-foreground',
    replace: 'text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '10f8fafdf967', commit: '826afece' };
