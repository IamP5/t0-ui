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
  { name: 'sidebar-09', description: 'Collapsible nested sidebars.' },
  { name: 'sidebar-10', description: 'A sidebar in a popover.' },
  { name: 'sidebar-11', description: 'A sidebar with a collapsible file tree.' },
  { name: 'sidebar-12', description: 'A sidebar with a calendar.' },
  { name: 'sidebar-13', description: 'A sidebar in a dialog.' },
  { name: 'sidebar-14', description: 'A sidebar on the right.' },
  { name: 'sidebar-15', description: 'A left and right sidebar.' },
  { name: 'sidebar-16', description: 'A sidebar with a sticky site header.' },
];

/** The CLI version every printed command pins, as scripts/registry-manifest.ts has it. */
const SHADCN_VERSION = '4.24.1';

export const installCommand = (name: string) => `npx shadcn@${SHADCN_VERSION} add @t0/${name}`;
