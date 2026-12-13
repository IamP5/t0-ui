import type { Unfollowed } from '../model';

export const unfollowed: readonly Unfollowed[] = [
  {
    file: 'projects/docs/src/app/create/create-page.html',
    text: 'style.scope()',
    why: 'the class of the chosen style, `style-<name>`, or none before its stylesheet is in the document. Every rule of projects/docs/src/app/create/generated/styles/style-<name>.css is written under it, and the page loads that stylesheet as text, so it is in neither stylesheet Tailwind compiles',
  },
];
