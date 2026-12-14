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
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/70',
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
    find: 'text-foreground',
    replace: 'text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '4f10abfdecd1', commit: '55511186' };
