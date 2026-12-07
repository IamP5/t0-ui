import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'field/field.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Field', {
      children: [
        part(FILE, 'FieldLabel'),
        part(FILE, 'FieldTitle'),
        part(FILE, 'FieldDescription'),
        part(FILE, 'FieldError'),
      ],
    }),
    on: ANYWHERE,
  },
  // A choice card: a FieldLabel that wraps a whole Field and tints when its control is checked.
  {
    ...part(FILE, 'FieldLabel', {
      children: [
        part(FILE, 'Field', {
          children: [
            part(FILE, 'FieldTitle'),
            part(FILE, 'FieldDescription'),
            part(FILE, 'FieldError'),
          ],
        }),
      ],
    }),
    on: ANYWHERE,
  },
  // The words on the line, such as "Or continue with", sit on a patch of the page color.
  {
    ...part(FILE, 'FieldSeparator', {
      children: [part(FILE, 'FieldSeparator', { member: 'contentClasses' })],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a hovered link in FieldDescription turns the accent color',
    file: FILE,
    find: '[&>a:hover]:text-foreground',
    replace: '[&>a:hover]:text-primary',
    expect: 'NEW',
  },
  {
    name: 'the words on a FieldSeparator at 50% opacity',
    file: FILE,
    find: 'bg-background px-2 text-muted-foreground',
    replace: 'bg-background px-2 text-muted-foreground/50',
    expect: 'NEW',
  },
  {
    name: 'FieldError text at 60% opacity',
    file: FILE,
    find: "'text-sm font-normal text-destructive ",
    replace: "'text-sm font-normal text-destructive/60 ",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '4e7997dd3325', commit: '931c53e' };
