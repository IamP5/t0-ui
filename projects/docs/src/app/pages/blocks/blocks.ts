export interface Block {
  /** The registry item, and the name `/view/<name>` draws. */
  readonly name: string;
  /** The item's description in its `<name>.meta.json`. A spec holds the two together. */
  readonly description: string;
}

/** The blocks the page shows, in order. */
export const BLOCKS: readonly Block[] = [
  {
    name: 'preview',
    description: 'A wall of cards that shows the components together: forms, charts, dialogs, menus and empty states.',
  },
  {
    name: 'preview-02',
    description: 'A second wall of cards: finance, music and smart-home screens built from the components.',
  },
  { name: 'sidebar-01', description: 'A simple sidebar with navigation grouped by section.' },
  { name: 'sidebar-02', description: 'A sidebar with collapsible sections.' },
  { name: 'sidebar-03', description: 'A sidebar with submenus.' },
  { name: 'sidebar-04', description: 'A floating sidebar with submenus.' },
  { name: 'sidebar-05', description: 'A sidebar with collapsible submenus.' },
  { name: 'sidebar-06', description: 'A sidebar with submenus as dropdowns.' },
  { name: 'sidebar-07', description: 'A sidebar that collapses to icons.' },
  { name: 'sidebar-08', description: 'An inset sidebar with secondary navigation.' },
];

/** The CLI version every printed command pins, as scripts/registry-manifest.ts has it. */
const SHADCN_VERSION = '4.24.1';

export const installCommand = (name: string) => `npx shadcn@${SHADCN_VERSION} add @t0/${name}`;
