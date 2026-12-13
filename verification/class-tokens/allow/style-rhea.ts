import type { Allow } from '../model';

export const allow: readonly Allow[] = [
  {
    file: 'projects/docs/src/app/pages/style-rhea.ts',
    token: 'style-rhea',
    why: 'the class every rule of projects/docs/src/styles/style-rhea.css is written under. The docs app loads that stylesheet as text, so it is in neither stylesheet Tailwind compiles',
  },
];
