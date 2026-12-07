import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'trace/trace.ts';

// A line holds a title, which sets no color, and a description. It sits on its own, in a link or a
// plain button, or in the collapsible trigger, which sets a color of its own around it.
const LINE = part(FILE, 'TraceLine', {
  children: [part(FILE, 'TraceTitle'), part(FILE, 'TraceDescription')],
});

export const roots: readonly Root[] = [
  { ...LINE, on: ANYWHERE },
  { ...part(FILE, 'TraceCollapsibleTrigger', { children: [LINE] }), on: ANYWHERE },
  { ...part(FILE, 'TraceCollapsiblePanel', { member: 'innerClasses' }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'TraceLine text at 50% opacity',
    file: FILE,
    find: 'gap-2 text-sm text-muted-foreground transition-colors',
    replace: 'gap-2 text-sm text-muted-foreground/50 transition-colors',
    expect: 'NEW',
  },
  {
    name: 'the text in a TraceCollapsiblePanel turns the accent color',
    file: FILE,
    find: 'leading-relaxed wrap-break-word text-muted-foreground',
    replace: 'leading-relaxed wrap-break-word text-primary',
    expect: 'NEW',
  },
  {
    name: 'a hovered TraceCollapsibleTrigger names a text color that is not a theme token',
    file: FILE,
    find: 'outline-none hover:text-foreground focus-visible:ring-3',
    replace: 'outline-none hover:text-brand focus-visible:ring-3',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'f70618c0681e', commit: '1d52e2b' };
