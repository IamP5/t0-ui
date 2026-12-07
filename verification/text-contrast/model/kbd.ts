import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'kbd/kbd.ts';

export const roots: readonly Root[] = [{ ...part(FILE, 'Kbd'), on: ANYWHERE }];

// `in-data-[slot=tooltip-content]:` holds only inside a TooltipContent, never on the page, a card
// or a popover. The check reads it as a state of the Kbd itself and cannot tie it to a parent, so
// the Kbd inside a tooltip is not measured here. Measured once by hand with TooltipContent as the
// parent: 10.96:1 at worst in light and 15.25:1 in dark.
export const impossible: readonly (readonly string[])[] = [['in-data-[slot=tooltip-content]']];

export const mutations: readonly Mutation[] = [
  {
    name: 'Kbd text at 50% opacity',
    file: FILE,
    find: 'font-medium text-muted-foreground select-none',
    replace: 'font-medium text-muted-foreground/50 select-none',
    expect: 'NEW',
  },
  {
    name: 'Kbd names a text color that is not a theme token',
    file: FILE,
    find: 'font-medium text-muted-foreground select-none',
    replace: 'font-medium text-brand select-none',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '915cd8aecda3', commit: 'efc806c' };
