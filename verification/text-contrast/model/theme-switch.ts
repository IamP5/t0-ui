import { type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'theme-switch/theme-switch.ts';

// The switch has the colors of a Button, which model/button.ts measures under a label. This one draws
// its own icon, takes no content, and has its name in `aria-label`. WCAG asks 3:1 of an icon, not 4.5:1.
export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ThemeSwitch', member: 'classes', why: 'it holds a sun or a moon icon, and no content of an app' },
];

const LOOK = 'buttonVariants({ variant: this.variant(), size: this.size() })';

export const mutations: readonly Mutation[] = [
  {
    name: 'the switch names a background that is not a theme token',
    file: FILE,
    find: LOOK,
    replace: `${LOOK}, 'bg-surface'`,
    expect: 'OUT OF STEP',
  },
  {
    name: 'the switch loses the colors of a Button, so its noText entry excuses nothing',
    file: FILE,
    find: LOOK,
    replace: "'size-8'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '629a69aef29c', commit: '55511186' };
