import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'toast/toast.ts';

// A toast is `bg-popover text-popover-foreground` over the page: the region around it is
// transparent. The action and the close button are measured in every Button variant an app can
// give them.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Toast', {
      children: [
        part(FILE, 'ToastDescription'),
        part(FILE, 'ToastAction'),
        // It holds an icon, measured here as if it were text.
        part(FILE, 'ToastClose'),
        // The icon of an error toast, measured here as if it were text.
        part(FILE, 'ToastIcon', { member: 'errorIconClasses' }),
      ],
    }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  {
    file: FILE,
    cls: 'ToastRegion',
    member: 'classes',
    why: 'the transparent box the toasts are placed in',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'ToastDescription text at 80% opacity',
    file: FILE,
    find: "override('text-sm text-muted-foreground', this.userClass())",
    replace: "override('text-sm text-muted-foreground/80', this.userClass())",
    expect: 'NEW',
  },
  {
    name: 'ToastClose hover text at 50% opacity',
    file: FILE,
    find: 'hover:text-foreground"',
    replace: 'hover:text-foreground/50"',
    expect: 'NEW',
  },
  {
    name: 'Toast surface of an unknown color',
    file: FILE,
    find: 'border bg-popover text-popover-foreground',
    replace: 'border bg-brand text-popover-foreground',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '159f8071162d', commit: '57ebbb5' };
