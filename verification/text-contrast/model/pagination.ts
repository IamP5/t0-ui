import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'pagination/pagination.ts';

// With an indicator the current link drops its own background and sits on the indicator.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Pagination', {
      children: [
        part(FILE, 'PaginationContent', {
          children: [
            part(FILE, 'PaginationItem', {
              children: [
                part(FILE, 'PaginationLink', {
                  under: [{ when: 'data-highlight-target', cls: 'PaginationIndicator', member: 'classes' }],
                }),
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
    find: ": buttonVariants({ variant: 'ghost', size: this.size() }),\n        indicatedClasses,",
    replace: ": buttonVariants({ variant: 'default', size: this.size() }),\n        indicatedClasses,",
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
  {
    name: 'the PaginationIndicator is drawn in the color of the label on it',
    file: FILE,
    find: '-z-10 border',
    replace: 'bg-foreground dark:bg-foreground -z-10 border',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '670089c662ac', commit: 'e8ada096' };
