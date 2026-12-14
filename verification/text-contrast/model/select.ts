import {
  ANYWHERE,
  PAGE,
  part,
  type Confirmed,
  type Mutation,
  type NoText,
  type Root,
  type TemplateNoText,
} from '../model';

const FILE = 'select/select.ts';

// With a SelectHighlight the highlighted row drops its own background and sits on the highlight.
const under = [{ when: 'data-highlight-target', cls: 'SelectHighlight', member: 'classes' }];

export const roots: readonly Root[] = [
  { ...part(FILE, 'SelectTrigger'), on: ANYWHERE },
  {
    ...part(FILE, 'SelectContent', {
      children: [part(FILE, 'SelectGroupLabel'), part(FILE, 'SelectItem', { under })],
    }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'SelectSeparator', member: 'classes', why: 'a 1px line' },
];

export const templateNoText: readonly TemplateNoText[] = [
  {
    file: FILE,
    cls: 'SelectTrigger',
    raw: 'text-muted-foreground',
    why: 'the chevron icon, which holds no text',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the SelectTrigger placeholder at 60% opacity',
    file: FILE,
    find: 'data-placeholder:text-muted-foreground',
    replace: 'data-placeholder:text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'the text of a focused SelectItem takes the color of its accent background',
    file: FILE,
    find: 'focus:bg-accent focus:text-accent-foreground ',
    replace: 'focus:bg-accent focus:text-accent ',
    expect: 'NEW',
  },
  {
    name: 'the SelectHighlight is drawn in the color of the text on it',
    file: FILE,
    find: "'bg-accent ",
    replace: "'bg-accent-foreground ",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'e41451ee12a2', commit: '55511186' };
