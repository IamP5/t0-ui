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
    find: 'text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
    replace: 'text-destructive',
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

export const confirmed: Confirmed = { fingerprint: '587675cf7b50', commit: '55511186' };
