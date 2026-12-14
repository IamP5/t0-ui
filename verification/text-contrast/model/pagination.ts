import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'pagination/pagination.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Pagination', {
      children: [
        part(FILE, 'PaginationContent', {
          children: [
            part(FILE, 'PaginationItem', {
              children: [
                part(FILE, 'PaginationLink'),
                part(FILE, 'PaginationPrevious'),
                part(FILE, 'PaginationNext'),
                part(FILE, 'PaginationEllipsis'),
              ],
            }),
          ],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a PaginationLink that is not the current page draws as the default button',
    file: FILE,
    find: ": buttonVariants({ variant: 'ghost', size: this.size() }),\n      this.userClass(),",
    replace: ": buttonVariants({ variant: 'default', size: this.size() }),\n      this.userClass(),",
    expect: 'NEW',
  },
  {
    name: 'the PaginationPrevious draws its text at 50% opacity',
    file: FILE,
    find: "'ps-1.5!',",
    replace: "'ps-1.5! text-muted-foreground/50',",
    expect: 'NEW',
  },
  {
    name: 'the PaginationEllipsis names a text color that is not a theme token',
    file: FILE,
    find: 'items-center justify-center',
    replace: 'text-brand items-center justify-center',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '7a41d4f2a888', commit: '55511186' };
