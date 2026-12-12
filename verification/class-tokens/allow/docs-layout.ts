import type { Allow, Unfollowed } from '../model';

export const allow: readonly Allow[] = [
  {
    file: 'projects/docs/src/app/docs/layout/docs-title-block.ts',
    token: 'docs-nav',
    why: "upstream's marker on the title row: the site footer selects it with `group-has-[.docs-nav]/body:` and the parity region `title-block` finds the row by it. It has no CSS of its own",
  },
];

export const unfollowed: readonly Unfollowed[] = [
  {
    file: 'projects/docs/src/app/docs/layout/nodes/doc-nodes.ts',
    text: 'node.previewClass',
    why: 'the classes are page data: the `previewClass` of a `::preview` line in projects/docs/content, which Tailwind reads through the `@source` of projects/docs/src/content.css',
  },
  {
    file: 'projects/docs/src/app/docs/layout/nodes/doc-nodes.ts',
    text: 'node.className',
    why: 'the classes are page data: the `class` of a `:::callout` line in projects/docs/content, which Tailwind reads through the `@source` of projects/docs/src/content.css',
  },
  {
    file: 'projects/docs/src/app/docs/prose/callout.ts',
    text: 'icon.className',
    why: 'the classes are page data: the `iconClass` of a `:::callout` line in projects/docs/content, which Tailwind reads through the `@source` of projects/docs/src/content.css',
  },
];
