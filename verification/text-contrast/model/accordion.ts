import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'accordion/accordion.ts';

export const roots: readonly Root[] = [
  { ...part(FILE, 'AccordionTrigger'), on: ANYWHERE },
  { ...part(FILE, 'AccordionPanel'), on: ANYWHERE },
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

export const confirmed: Confirmed = { fingerprint: '2b82e41fe530', commit: '0ad40d3' };
