import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'popover/popover.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'PopoverContent', { children: [part(FILE, 'PopoverDescription')] }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  {
    file: FILE,
    cls: 'PopoverArrow',
    member: 'classes',
    why: 'an arrow the color of its popover',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'PopoverDescription text at 80% opacity',
    file: FILE,
    find: "cn('text-muted-foreground', this.userClass())",
    replace: "cn('text-muted-foreground/80', this.userClass())",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'e45d9a1b0351', commit: '0ad40d3' };
