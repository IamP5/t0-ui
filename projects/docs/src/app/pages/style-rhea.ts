// ui.shadcn.com draws its landing cards and the demos of eight component pages in shadcn's rhea
// style, and the registry components the docs app imports are nova. An element that draws them in
// rhea takes this class and calls `styleLayer` with the two exports of this file: the landing
// cards, and a demo frame whose `styleName` is rhea. The preview of the create page does not use
// this stylesheet: see create/preview-style.ts.

/** The class the rules of `styles/style-rhea.css` are written under. */
export const STYLE_RHEA = 'style-rhea';

// The build's text loader gives the stylesheet as a string in a chunk of its own, so it is in
// neither stylesheet of the app and loads with the first element that draws in this style.
export const readStyleRhea = () =>
  // @ts-expect-error TypeScript has no type for a stylesheet. The text loader makes its default export a string.
  (import('../../styles/style-rhea.css', { with: { loader: 'text' } }) as Promise<{ default: string }>).then((module) => module.default);
