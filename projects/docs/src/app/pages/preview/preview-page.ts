import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { STOCK_PRESET_ATTRIBUTE } from './stock-preset';
import { BLOCKS } from '../blocks/blocks';
import { StyleNewYorkV4 } from '../style-new-york-v4';
import { ViewOutlet } from './view';
import { findView } from './views';

/**
 * True for a block made for the registry's own style: shadcn's two walls of cards, and every block that is the
 * registry's own. Every other block is a port of a new-york-v4 block of shadcn's.
 */
const isStock = (name: string) => name === 'preview' || name === 'preview-02' || BLOCKS.some((block) => block.name === name && block.upstream === false);

// Rendered bare, outside the site chrome: an iframe or a screenshot shows one block or example.
// It draws in the stock preset, style Nova, and not in the colors of the docs site. A block of
// shadcn's under /view/:name is the exception: ui.shadcn.com shows it at /view/new-york-v4/<name>,
// in the new-york-v4 style and its site's colors, so here it draws in those too.
@Component({
  selector: 'docs-preview-page',
  imports: [StyleNewYorkV4, ViewOutlet],
  providers: [
    { provide: PREVIEW_CONTEXT, useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, styleTitle: 'Nova' }).asReadonly() },
  ],
  host: { class: 'relative block min-h-svh bg-background' },
  template: `
    @if (newYork()) {
      <div docsStyleNewYorkV4 class="contents"><docs-view [name]="name()" /></div>
    } @else {
      <docs-view [name]="name()" />
    }
  `,
})
export class PreviewPage {
  /** The `:name` route parameter. */
  readonly name = input.required<string>();

  /** The route's `data.style`: `new-york-v4` on /view/:name. */
  readonly style = input<string>();

  protected readonly newYork = computed(
    () => this.style() === 'new-york-v4' && findView(this.name())?.kind === 'block' && !isStock(this.name()),
  );

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    effect(() => root.toggleAttribute(STOCK_PRESET_ATTRIBUTE, !this.newYork()));
    inject(DestroyRef).onDestroy(() => root.removeAttribute(STOCK_PRESET_ATTRIBUTE));
  }
}
