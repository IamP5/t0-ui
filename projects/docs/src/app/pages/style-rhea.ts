// ui.shadcn.com draws its landing cards and the demos of eight component pages in shadcn's rhea
// style, in the page. Here those draw the registry's components with their `cn-*` names, from the
// tree the create page draws with (create/generated, which scripts/create-preview.ts writes), under
// rhea's own stylesheet. An element that draws in rhea takes this class and calls `styleLayer` with
// the two exports of this file: the landing cards, and a demo frame whose `styleName` is rhea.

/** The class the rules of rhea's stylesheet are written under. */
export const STYLE_RHEA = 'style-rhea';

// projects/registry/src/styles/style-rhea.css compiled into `@layer base`, with the breakpoints of
// the window. The build's text loader gives it as a string in a chunk of its own, so it is in
// neither stylesheet of the app and loads with the first element that draws in rhea.
export const readStyleRhea = () =>
  // @ts-expect-error TypeScript has no type for a stylesheet. The text loader makes its default export a string.
  (import('../create/generated/styles/page/style-rhea.css', { with: { loader: 'text' } }) as Promise<{ default: string }>).then((module) => module.default);
