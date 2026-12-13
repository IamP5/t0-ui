import type { Allow } from '../model';

export const allow: readonly Allow[] = [
  {
    file: 'projects/docs/src/app/pages/landing/cards-demo.ts',
    token: 'theme-neutral',
    why: "upstream's class on the landing card grid: the parity region `cards` and the mask `landing-cards` find the grid by `main .theme-neutral`. Upstream's legacy-themes.css gives it the neutral palette, which the site already has, so it has no CSS here",
  },
  {
    file: 'projects/docs/src/app/pages/landing/cards/ui-elements.ts',
    token: 'theme-neutral',
    why: "upstream's class on the alert dialog of the first landing card, which keeps the neutral palette of the grid on a popup drawn outside it. Its rule is in the styles of cards-demo.ts, not in a stylesheet Tailwind compiles",
  },
];
