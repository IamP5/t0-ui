import type { Allow } from '../model';

export const allow: readonly Allow[] = [
  {
    file: 'projects/docs/src/app/docs/layout/docs-title-block.ts',
    token: 'docs-nav',
    why: "upstream's marker on the title row: the site footer selects it with `group-has-[.docs-nav]/body:` and the parity region `title-block` finds the row by it. It has no CSS of its own",
  },
];
