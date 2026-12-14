import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root, type TemplateNoText } from '../model';

const FILE = 'stepper/stepper.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Stepper', {
      children: [
        part(FILE, 'StepperList', {
          children: [
            part(FILE, 'StepperItem', {
              children: [
                part(FILE, 'StepperTrigger', {
                  children: [part(FILE, 'StepperIndicator'), part(FILE, 'StepperTitle'), part(FILE, 'StepperDescription')],
                }),
              ],
            }),
          ],
        }),
        part(FILE, 'StepperContents', { children: [part(FILE, 'StepperContent')] }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [{ file: FILE, cls: 'StepperSeparator', member: 'classes', why: 'a 1px line' }];

export const templateNoText: readonly TemplateNoText[] = [
  { file: FILE, cls: 'StepperSeparator', raw: 'bg-primary', why: 'the part of the 1px line that a complete step draws' },
];

// `stepAttrs` writes them. An invalid step is never complete, and an upcoming one is none of the others.
export const impossible: readonly (readonly string[])[] = [
  ['data-complete', 'data-invalid'],
  ['data-complete', 'data-upcoming'],
  ['data-current', 'data-upcoming'],
  ['data-invalid', 'data-upcoming'],
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the title of an upcoming step at 50% opacity',
    file: FILE,
    find: 'wrap-anywhere hyphens-auto data-upcoming:text-muted-foreground',
    replace: 'wrap-anywhere hyphens-auto data-upcoming:text-muted-foreground/50',
    expect: 'NEW',
  },
  {
    name: 'the check of a complete step takes the color of the page behind it',
    file: FILE,
    find: 'data-complete:text-primary-foreground',
    replace: 'data-complete:text-primary',
    expect: 'NEW',
  },
  {
    name: 'the description of an invalid step names a text color that is not a theme token',
    file: FILE,
    find: 'wrap-anywhere data-invalid:text-destructive',
    replace: 'wrap-anywhere data-invalid:text-wrong',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '7e073e373799', commit: '826afec' };
