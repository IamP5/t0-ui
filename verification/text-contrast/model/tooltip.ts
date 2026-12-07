import {
  PAGE,
  part,
  type Confirmed,
  type Mutation,
  type Root,
  type TemplateNoText,
} from '../model';

const FILE = 'tooltip/tooltip.ts';

export const roots: readonly Root[] = [{ ...part(FILE, 'TooltipContent'), on: [PAGE] }];

export const templateNoText: readonly TemplateNoText[] = [
  {
    file: FILE,
    cls: 'TooltipContent',
    raw: 'bg-foreground',
    why: 'the arrow, the color of its tooltip',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'TooltipContent text at 50% opacity',
    file: FILE,
    find: 'text-xs text-background',
    replace: 'text-xs text-background/50',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '9d365ea91c13', commit: '537c222' };
