import type { Allow } from '../model';

export const allow: readonly Allow[] = [
  {
    file: 'projects/docs/src/app/pages/style-rhea.ts',
    token: 'style-rhea',
    why: 'the class every rule of rhea\'s stylesheet is written under, as projects/registry/src/styles/style-rhea.css writes it. The docs app loads that stylesheet, compiled by scripts/create-preview.ts, as text, so it is in neither stylesheet Tailwind compiles',
  },
];
