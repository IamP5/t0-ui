import { Component } from '@angular/core';
import { styleLayer } from './style-layer';

/** The class the rules of `styles/style-rhea.css` are written under, and the host's class below. */
export const STYLE_RHEA = 'style-rhea';

// The build's text loader gives the stylesheet as a string in a chunk of its own, so it is in
// neither stylesheet of the app and loads with the first element that draws in this style.
export const readStyleRhea = () =>
  // @ts-expect-error TypeScript has no type for a stylesheet. The text loader makes its default export a string.
  (import('../../styles/style-rhea.css', { with: { loader: 'text' } }) as Promise<{ default: string }>).then((module) => module.default);

// Draws what it holds in shadcn's rhea style. The registry components are nova, and ui.shadcn.com
// draws its landing cards and the preview of its create page in rhea, so those wrap their cards in
// this. A demo frame of a docs page takes the style from its `styleName` input and calls
// `styleLayer` itself. See StyleNewYorkV4 for popups and for why the content is hidden first.
@Component({
  selector: '[docsStyleRhea]',
  host: { class: 'style-rhea', '[style.visibility]': 'loading() ? "hidden" : null' },
  template: `<ng-content />`,
})
export class StyleRhea {
  protected readonly loading = styleLayer(STYLE_RHEA, readStyleRhea);
}
