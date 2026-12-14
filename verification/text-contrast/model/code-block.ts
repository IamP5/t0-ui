import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'code-block/code-block.ts';

// CodeBlockActions writes `[[data-slot=code-block]>&]:*:[button]:bg-background` for its children,
// so each child names its element. The copy button is always a <button>. The demo puts plain
// Buttons beside it as <button>, and the Button part is also used on <a>, as a download link is.
// `[button]` does not match an <a>, which keeps its own backgrounds.
// luma and rhea also write `*:data-[slot=button]:hover:bg-foreground/5` there. ui-sdk's Button
// sets `data-slot="button"` on each of the three, which code-block.verify.spec.ts and
// button.verify.spec.ts assert, so each names that slot.
const ACTIONS = part(FILE, 'CodeBlockActions', {
  children: [
    part(FILE, 'CodeBlockCopyButton', { element: 'button', slot: 'button' }),
    { ...BUTTON, element: 'button', slot: 'button' },
    { ...BUTTON, element: 'a', slot: 'button' },
  ],
});

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'CodeBlock', {
      children: [
        part(FILE, 'CodeBlockHeader', { children: [part(FILE, 'CodeBlockTitle'), ACTIONS] }),
        ACTIONS,
        // CodeBlockContent sets no color, so a line is measured on the block.
        part(FILE, 'CodeBlockLine'),
        part(FILE, 'CodeBlockFooter'),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'CodeBlockFooter text at 60% opacity',
    file: FILE,
    find: 'text-muted-foreground group-data-[size=sm]/code-block:px-2.5',
    replace: 'text-muted-foreground/60 group-data-[size=sm]/code-block:px-2.5',
    expect: 'NEW',
  },
  {
    name: 'the line number of a CodeBlockLine at 50% opacity',
    file: FILE,
    find: 'before:text-muted-foreground ',
    replace: 'before:text-muted-foreground/50 ',
    expect: 'NEW',
  },
  {
    name: 'the default CodeBlock names a text color that is not a theme token',
    file: FILE,
    find: "'border border-input text-foreground ",
    replace: "'border border-input text-brand ",
    expect: 'OUT OF STEP',
  },
  {
    name: 'a button right inside the block takes a background its text does not read on',
    file: FILE,
    find: '*:[button]:bg-background',
    replace: '*:[button]:bg-primary-foreground',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '2113be5e0c74', commit: '78aae6ae' };
