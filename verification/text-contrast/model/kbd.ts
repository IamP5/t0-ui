import { ANYWHERE, PAGE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'kbd/kbd.ts';

// A key reads differently inside a tooltip: `in-data-[slot=tooltip-content]:` swaps its colors
// there. TooltipContent gets its data-slot from the ui-sdk primitive, not from its host, so the
// fragment states it. tooltip.verify.spec.ts asserts it on the rendered element.
export const roots: readonly Root[] = [
  { ...part(FILE, 'Kbd'), on: ANYWHERE },
  {
    ...part('tooltip/tooltip.ts', 'TooltipContent', {
      slot: 'tooltip-content',
      children: [part(FILE, 'Kbd')],
    }),
    on: [PAGE],
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'Kbd inside a tooltip takes the page text color',
    file: FILE,
    find: 'in-data-[slot=tooltip-content]:text-background ',
    replace: 'in-data-[slot=tooltip-content]:text-foreground ',
    expect: 'NEW',
  },
  {
    name: 'Kbd text at 50% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/50',
    expect: 'NEW',
  },
  {
    name: 'Kbd names a text color that is not a theme token',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'a6adf16e6c47', commit: 'f9e24875' };
