import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { STOCK_PRESET_ATTRIBUTE } from './stock-preset';
import { BLOCKS } from '../blocks/blocks';
import { ViewOutlet } from './view';
import { findView } from './views';

/**
 * True for a block made for the registry's own style: shadcn's two walls of cards, and every block that is the
 * registry's own. Every other block is a port of a block of shadcn's.
 */
const isStock = (name: string) => name === 'preview' || name === 'preview-02' || BLOCKS.some((block) => block.name === name && block.upstream === false);

// Rendered bare, outside the site chrome: an iframe or a screenshot shows one block or example.
// It draws in the stock preset and not in the colors of the docs site. A block of shadcn's under
// /view/:name is the exception: the blocks page frames it, so it draws in the site's colors.
@Component({
  selector: 'docs-preview-page',
  imports: [ViewOutlet],
  providers: [
    { provide: PREVIEW_CONTEXT, useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, styleTitle: 't0' }).asReadonly() },
  ],
  host: { class: 'relative block min-h-svh bg-background' },
  template: `
    <docs-view [name]="name()" />
  `,
})
export class PreviewPage {
  /** The `:name` route parameter. */
  readonly name = input.required<string>();

  /** The route's `data.framed`: true on /view/:name, which the blocks page frames. */
  readonly framed = input(false);

  protected readonly siteColors = computed(
    () => this.framed() && findView(this.name())?.kind === 'block' && !isStock(this.name()),
  );

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    effect(() => root.toggleAttribute(STOCK_PRESET_ATTRIBUTE, !this.siteColors()));
    inject(DestroyRef).onDestroy(() => root.removeAttribute(STOCK_PRESET_ATTRIBUTE));
  }
}
