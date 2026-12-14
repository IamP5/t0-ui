import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'accordion/accordion.ts';

export const roots: readonly Root[] = [
  // The item sets no color in nova. maia, mira, luma and rhea tint an open item with
  // `data-open:bg-muted/50`, which is then the surface under its trigger and its panel.
  {
    ...part(FILE, 'AccordionItem', {
      children: [
        part(FILE, 'AccordionTrigger'),
        // The panel sets no color. The element inside it holds the text and the link colors.
        part(FILE, 'AccordionPanel', { member: 'innerClasses' }),
      ],
    }),
    on: ANYWHERE,
  },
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

export const confirmed: Confirmed = { fingerprint: '12dca035c973', commit: '55511186' };
