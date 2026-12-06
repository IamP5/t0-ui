import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'field/field.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Field', {
      children: [
        part(FILE, 'FieldLabel'),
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
          children: [part(FILE, 'FieldDescription'), part(FILE, 'FieldError')],
        }),
      ],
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
];

export const confirmed: Confirmed = { fingerprint: 'd1bc842adb82', commit: '0ad40d3' };
