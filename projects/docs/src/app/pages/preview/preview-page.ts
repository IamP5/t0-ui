import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { STOCK_PRESET_ATTRIBUTE } from './stock-preset';
import { ViewOutlet } from './view';

// Rendered bare, outside the site chrome: an iframe or a screenshot shows one block or example.
// It draws in the stock preset, style Nova, and not in the colors of the docs site.
@Component({
  selector: 'docs-preview-page',
  imports: [ViewOutlet],
  providers: [
    { provide: PREVIEW_CONTEXT, useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, styleTitle: 'Nova' }).asReadonly() },
  ],
  host: { class: 'relative block min-h-svh bg-background' },
  template: `<docs-view [name]="name()" />`,
})
export class PreviewPage {
  /** The `:name` route parameter. */
  readonly name = input.required<string>();

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    root.setAttribute(STOCK_PRESET_ATTRIBUTE, '');
    inject(DestroyRef).onDestroy(() => root.removeAttribute(STOCK_PRESET_ATTRIBUTE));
  }
}
