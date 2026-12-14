import { type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'rating/rating.ts';

// A rating draws icons and no text. Its one text is the score in a field, which is hidden and is
// there for a screen reader. WCAG asks 3:1 of an icon, which this check does not measure.
export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'Rating', member: 'classes', why: 'its color is that of the full stars, which are icons' },
  { file: FILE, cls: 'Rating', member: 'emptyClasses', why: 'the empty stars are icons' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the full stars take a color that is not a theme token',
    file: FILE,
    find: 'items-center text-primary',
    replace: 'items-center text-brand',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the empty stars lose their colors, so their noText entry excuses nothing',
    file: FILE,
    find: "'text-muted-foreground/60 [&_svg]:fill-none group-aria-invalid/rating:text-destructive'",
    replace: "'[&_svg]:fill-none'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '77a5373a7fe4', commit: '55511186' };
