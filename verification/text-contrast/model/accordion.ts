import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'accordion/accordion.ts';

export const roots: readonly Root[] = [
  { ...part(FILE, 'AccordionTrigger'), on: ANYWHERE },
  // The panel sets no color. The element inside it holds the text and the link colors.
  { ...part(FILE, 'AccordionPanel', { member: 'innerClasses' }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a hovered link in AccordionPanel turns the accent color',
    file: FILE,
    find: '[&_a]:hover:text-foreground',
    replace: '[&_a]:hover:text-primary',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '427338f9f4c3', commit: 'd1d3b10' };
