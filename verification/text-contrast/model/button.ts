import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

/**
 * The look of Button and of every trigger and close part that takes `variant`. A fragment whose
 * part holds buttons imports this and lists it in that part's `children`.
 */
export const BUTTON = part('button/button.ts', 'ButtonStyle');

export const roots: readonly Root[] = [{ ...BUTTON, on: ANYWHERE }];

export const mutations: readonly Mutation[] = [
  {
    name: 'the link Button draws its label in plain --primary',
    file: 'button/button.ts',
    find: "link: 'text-[color:color-mix(in_oklab,var(--primary),var(--foreground)_50%)] ",
    replace: "link: 'text-primary ",
    expect: 'NEW',
  },
  {
    name: "the destructive Button takes shadcn's dark hover tint under its label",
    file: 'button/button.ts',
    find: 'dark:hover:bg-destructive/25 ',
    replace: 'dark:hover:bg-destructive/30 ',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'fe7795a94825', commit: 'a208c7e' };
