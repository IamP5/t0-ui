import { Component, ElementRef, afterRenderEffect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@ui-sdk/angular/button';
import { ScrollArea, ScrollAreaScrollbar } from '@/components/ui/scroll-area/scroll-area';
import { BLOCK_CATEGORIES } from './blocks';

// Upstream's BlocksNav: "Featured", then a link for each category of blocks, the current one in the primary color.
// ui-sdk's Button rides along so an agent finds each link. "blocks", for a screen reader and an
// agent only, keeps "Login" from naming every control of the login blocks' viewers below.
@Component({
  selector: 'docs-blocks-nav',
  imports: [Button, RouterLink, ScrollArea, ScrollAreaScrollbar],
  host: { class: 'relative block overflow-hidden' },
  template: `
    <nav t0ScrollArea aria-label="Block categories" class="max-w-none">
      <div class="flex items-center">
        @for (link of links; track link.slug) {
          <a
            uiButton
            [routerLink]="link.slug ? ['/blocks', link.slug] : '/blocks'"
            [attr.data-active]="link.slug === active()"
            [attr.aria-current]="link.slug === active() ? 'page' : null"
            class="flex h-7 items-center justify-center px-4 text-center text-base font-medium text-muted-foreground transition-colors hover:text-primary data-[active=true]:text-primary"
          >
            {{ link.name }} <span class="sr-only">blocks</span>
          </a>
        }
      </div>
      <div t0ScrollAreaScrollbar orientation="horizontal" class="invisible"></div>
    </nav>
  `,
})
export class BlocksNav {
  /** The slug of the category the page lists, or `''` on the featured page. */
  readonly active = input.required<string>();

  protected readonly links = [{ name: 'Featured', slug: '' }, ...BLOCK_CATEGORIES];

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // On a phone the links scroll sideways, so the current one can start out of view. `scrollIntoView` would scroll the page too.
    afterRenderEffect(() => {
      this.active();
      const link = host.querySelector('[data-active=true]');
      const viewport = link?.closest('section');
      if (!link || !viewport) return;
      const [box, view] = [link.getBoundingClientRect(), viewport.getBoundingClientRect()];
      // The room beside the name may be cut off.
      const room = parseFloat(getComputedStyle(link).paddingLeft) || 0;
      if (box.left + room < view.left || box.right - room > view.right) {
        viewport.scrollBy({ left: (box.left + box.right - view.left - view.right) / 2 });
      }
    });
  }
}
