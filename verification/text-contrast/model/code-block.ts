import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'code-block/code-block.ts';

// CodeBlockActions writes `[[data-slot=code-block]>&]:*:[button]:bg-background` for its children,
// so each child names its element. The copy button is always a <button>. The demo puts plain
// Buttons beside it as <button>, and the Button part is also used on <a>, as a download link is.
// `[button]` does not match an <a>, which keeps its own backgrounds.
const ACTIONS = part(FILE, 'CodeBlockActions', {
  children: [
    part(FILE, 'CodeBlockCopyButton', { element: 'button' }),
    { ...BUTTON, element: 'button' },
    { ...BUTTON, element: 'a' },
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
    find: "'flex min-w-0 shrink-0 items-center gap-2 px-3 pb-3 text-muted-foreground ",
    replace: "'flex min-w-0 shrink-0 items-center gap-2 px-3 pb-3 text-muted-foreground/60 ",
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

export const confirmed: Confirmed = { fingerprint: 'c48718c7f593', commit: 'd7b1419' };
