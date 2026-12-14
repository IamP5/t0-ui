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

const FILE = 'combobox/combobox.ts';

// With a ComboboxHighlight the highlighted row drops its own background and sits on the highlight.
const under = [{ when: 'data-highlight-target', cls: 'ComboboxHighlight', member: 'classes' }];

// The group draws the surface of the field: `dark:bg-input/30` over the container. The input and
// the two icon buttons sit on it. The buttons hold an icon, measured here as if it were text.
const INPUT_GROUP = part(FILE, 'ComboboxInputGroup', {
  // ui-sdk's InputGroup sets it. combobox.verify.spec.ts asserts it on the rendered element.
  slot: 'input-group',
  children: [
    part(FILE, 'ComboboxInput'),
    part(FILE, 'ComboboxInputGroup', { member: 'triggerClasses' }),
    part(FILE, 'ComboboxInputGroup', { member: 'clearClasses' }),
  ],
});

export const roots: readonly Root[] = [
  { ...INPUT_GROUP, on: ANYWHERE },
  {
    ...part(FILE, 'ComboboxChips', {
      children: [
        part(FILE, 'ComboboxChip', {
          children: [part(FILE, 'ComboboxChip', { member: 'removeClasses' })],
        }),
      ],
    }),
    on: ANYWHERE,
  },
  {
    ...part(FILE, 'ComboboxContent', {
      slot: 'combobox-content',
      children: [
        part(FILE, 'ComboboxGroupLabel'),
        part(FILE, 'ComboboxItem', { under }),
        part(FILE, 'ComboboxEmpty'),
        // A combobox that opens from a button has its input inside the list.
        INPUT_GROUP,
      ],
    }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ComboboxSeparator', member: 'classes', why: 'a 1px line' },
];

export const templateNoText: readonly TemplateNoText[] = [
  {
    file: FILE,
    cls: 'ComboboxTrigger',
    raw: 'text-muted-foreground',
    why: 'the chevron icon, which holds no text',
  },
  {
    file: FILE,
    cls: 'ComboboxInputGroup',
    raw: 'text-muted-foreground',
    why: 'the chevron icon, which holds no text',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the ComboboxInput placeholder at 60% opacity',
    file: FILE,
    find: 'outline-none placeholder:text-muted-foreground ',
    replace: 'outline-none placeholder:text-muted-foreground/60 ',
    expect: 'NEW',
  },
  {
    name: 'the text of a highlighted ComboboxItem takes the color of its accent background',
    file: FILE,
    find: 'data-highlighted:bg-accent data-highlighted:text-accent-foreground ',
    replace: 'data-highlighted:bg-accent data-highlighted:text-accent ',
    expect: 'NEW',
  },
  {
    name: 'the ComboboxChip label names a text color that is not a theme token',
    file: FILE,
    find: 'text-foreground',
    replace: 'text-brand',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the ComboboxHighlight is drawn in the color of the text on it',
    file: FILE,
    find: "'bg-accent ",
    replace: "'bg-accent-foreground ",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '535f952e44e2', commit: '55511186' };
