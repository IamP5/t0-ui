import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root, type TemplateNoText } from '../model';

const FILE = 'tree-view/tree-view.ts';

// The tree draws no surface and sets no text color, so its rows sit on whatever the tree sits on. A
// selected or current row has its own background, or drops it and sits on the highlight.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Tree', {
      children: [
        part(FILE, 'TreeItemLabel', {
          under: [{ when: 'data-highlight-target', cls: 'TreeHighlight', member: 'classes' }],
          // The check mark and the dash are icons, measured here as if they were text.
          children: [part(FILE, 'TreeItemCheckbox')],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'TreeGroup', member: 'classes', why: 'its color is the one pixel line beside the rows of an open branch' },
  { file: FILE, cls: 'TreeItems', member: 'groupClasses', why: 'the same line, on the groups it draws from data' },
];

export const templateNoText: readonly TemplateNoText[] = [
  { file: FILE, cls: 'TreeItemIndicator', raw: 'text-destructive', why: 'the retry icon of a branch whose children failed to load' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the text of a selected row in a faded muted color on the fill of the row',
    file: FILE,
    find: 'data-selected:text-accent-foreground',
    replace: 'data-selected:text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'the highlight is drawn in the color of the text on it',
    file: FILE,
    find: "'-z-10 bg-accent",
    replace: "'-z-10 bg-foreground",
    expect: 'NEW',
  },
  {
    name: 'the dash takes the color of the mixed box',
    file: FILE,
    find: 'data-indeterminate:text-primary-foreground',
    replace: 'data-indeterminate:text-primary',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'bc7d650b8503', commit: '826afece' };
