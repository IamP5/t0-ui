import type { Confirmed, Mutation, NoText, Root, TemplateNoText } from '../model';

const FILE = 'sparkline/sparkline.ts';

// A sparkline draws lines in the text color it inherits, and no text.
export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'Sparkline', member: 'trailClasses', why: 'the line after the cursor, drawn again in a dim color' },
];

export const templateNoText: readonly TemplateNoText[] = [
  { file: FILE, cls: 'Sparkline', raw: 'bg-muted-foreground/50', why: 'the cursor, a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the line after the cursor names a color that is not a theme token',
    file: FILE,
    find: 'text-muted-foreground/30',
    replace: 'text-brand/30',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '587f9d36fd2b', commit: 'f125cb44' };
