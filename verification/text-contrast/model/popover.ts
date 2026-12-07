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
    find: "override('text-muted-foreground', this.userClass())",
    replace: "override('text-muted-foreground/80', this.userClass())",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '55e63f87da8f', commit: 'a4a3000' };
