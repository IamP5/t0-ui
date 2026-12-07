import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

export const roots: readonly Root[] = [
  { ...part('badge/badge.ts', 'Badge'), on: ANYWHERE },
  { ...part('badge/badge.ts', 'BadgeLink'), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the default Badge names a text color that is not a theme token',
    file: 'badge/badge.ts',
    find: "default: 'bg-primary text-primary-foreground ",
    replace: "default: 'bg-primary text-brand ",
    expect: 'OUT OF STEP',
  },
  {
    name: "the destructive Badge draws its label in shadcn's plain --destructive",
    file: 'badge/badge.ts',
    find: "'bg-destructive/10 text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] ",
    replace: "'bg-destructive/10 text-destructive ",
    expect: 'NEW',
  },
  {
    name: "the link Badge draws its label in shadcn's plain --primary",
    file: 'badge/badge.ts',
    find: "link: 'text-[color:color-mix(in_oklab,var(--primary),var(--foreground)_50%)] ",
    replace: "link: 'text-primary ",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '5b659c464c04', commit: '27e5462' };
