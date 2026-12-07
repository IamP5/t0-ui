import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'sheet/sheet.ts';

// The panel is `bg-popover text-popover-foreground`, the POPOVER container, and `model/button.ts`
// measures every Button there. So the buttons of a footer are not listed again.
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
    find: "override('text-sm text-muted-foreground', this.userClass())",
    replace: "override('text-sm text-muted-foreground/80', this.userClass())",
    expect: 'NEW',
  },
  {
    name: 'SheetTitle text at 50% opacity',
    file: FILE,
    find: 'font-medium text-foreground',
    replace: 'font-medium text-foreground/50',
    expect: 'NEW',
  },
  {
    name: 'SheetContent names a text color that is not a theme token',
    file: FILE,
    find: 'text-sm text-popover-foreground shadow-lg',
    replace: 'text-sm text-brand shadow-lg',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'aaa8cf8f4b44', commit: '00baaf6' };
