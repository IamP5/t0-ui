import type { Allow } from '../model';

export const allow: readonly Allow[] = [
  {
    file: 'projects/docs/src/app/pages/landing/cards-demo.ts',
    token: 'theme-neutral',
    why: "upstream's class on the landing card grid: the parity region `cards` and the mask `landing-cards` find the grid by `main .theme-neutral`. Upstream's legacy-themes.css gives it the neutral palette, which the site already has, so it has no CSS here",
  },
];
