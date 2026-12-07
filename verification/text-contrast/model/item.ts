import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'item/item.ts';

// An item holds the same parts whether it is a row or a link. The demo puts a button in the
// actions of a row. A link holds no button: HTML allows no control inside an `<a>`.
const inside = (actions: readonly Root['children'][number][]) => [
  part(FILE, 'ItemHeader'),
  part(FILE, 'ItemMedia'),
  part(FILE, 'ItemContent', { children: [part(FILE, 'ItemTitle'), part(FILE, 'ItemDescription')] }),
  part(FILE, 'ItemActions', { children: actions }),
  part(FILE, 'ItemFooter'),
];

export const roots: readonly Root[] = [
  { ...part(FILE, 'Item', { children: inside([BUTTON]) }), on: ANYWHERE },
  { ...part(FILE, 'ItemLink', { children: inside([]) }), on: ANYWHERE },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ItemSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a hovered link in ItemDescription turns the accent color, as in shadcn',
    file: FILE,
    find: '[&>a:hover]:text-foreground',
    replace: '[&>a:hover]:text-primary',
    expect: 'NEW',
  },
  {
    name: 'ItemDescription text at 70% opacity',
    file: FILE,
    find: 'font-normal text-muted-foreground ',
    replace: 'font-normal text-muted-foreground/70 ',
    expect: 'NEW',
  },
  {
    name: 'the muted Item names a surface that is not a theme token',
    file: FILE,
    find: "muted: 'border-transparent bg-muted/50'",
    replace: "muted: 'border-transparent bg-brand/50'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '1aa45c16433d', commit: '5d94537' };
