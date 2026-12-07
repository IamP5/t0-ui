import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'table/table.ts';

// A cell sets no color, so its text is the table's inherited color on whatever its row draws.
const ROW = (cell: 'TableHead' | 'TableCell') =>
  part(FILE, 'TableRow', { children: [part(FILE, cell)] });

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Table', {
      children: [
        part(FILE, 'TableCaption'),
        part(FILE, 'TableHeader', { children: [ROW('TableHead')] }),
        part(FILE, 'TableBody', { children: [ROW('TableCell')] }),
        part(FILE, 'TableFooter', { children: [ROW('TableCell')] }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'TableCaption text at 70% opacity',
    file: FILE,
    find: "override('mt-4 text-sm text-muted-foreground', this.userClass())",
    replace: "override('mt-4 text-sm text-muted-foreground/70', this.userClass())",
    expect: 'NEW',
  },
  {
    name: 'a selected TableRow is filled with the accent color under text that stays the foreground',
    file: FILE,
    find: 'data-[state=selected]:bg-muted',
    replace: 'data-[state=selected]:bg-primary',
    expect: 'NEW',
  },
  {
    name: 'TableHead names a text color that is not a theme token',
    file: FILE,
    find: 'whitespace-nowrap text-foreground',
    replace: 'whitespace-nowrap text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '04415e90cdbc', commit: 'c69aa1a' };
