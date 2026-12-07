import {
  PAGE,
  part,
  type Confirmed,
  type Mutation,
  type NoText,
  type Part,
  type Root,
} from '../model';

const FILE = 'dropdown-menu/dropdown-menu.ts';

const items: readonly Part[] = [
  part(FILE, 'MenuItem', { children: [part(FILE, 'MenuShortcut')] }),
  part(FILE, 'MenuCheckboxItem'),
  part(FILE, 'MenuRadioItem'),
  part(FILE, 'MenuSubTrigger'),
  part(FILE, 'MenuLabel'),
];

export const roots: readonly Root[] = [
  { ...part(FILE, 'MenuContent', { children: items }), on: [PAGE] },
  { ...part(FILE, 'MenuSubContent', { children: items }), on: [PAGE] },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'MenuSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'MenuShortcut keeps its muted text on a highlighted item',
    file: FILE,
    find: ' group-data-highlighted/menu-item:text-accent-foreground',
    replace: '',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'd29eb953cf2e', commit: '8569dee' };
