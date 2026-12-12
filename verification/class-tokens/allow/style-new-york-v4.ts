import type { Allow } from '../model';

export const allow: readonly Allow[] = [
  {
    file: 'projects/docs/src/app/pages/style-new-york-v4.ts',
    token: 'style-new-york-v4',
    why: 'the class every rule of projects/docs/src/styles/style-new-york-v4.css is written under. The docs app loads that stylesheet as text, so it is in neither stylesheet Tailwind compiles',
  },
];
