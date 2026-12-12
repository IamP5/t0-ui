import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@/components/ui/button/button';
import { HeroButton } from '../../site/hero-button';
import { PageNav } from '../../site/page-nav';
import { PageFrame } from '../page-frame';
import { StyleNewYorkV4 } from '../style-new-york-v4';
import { BlockViewer } from './block-viewer';
import { blocksIn, featuredBlocks, findCategory } from './blocks';
import { BlocksNav } from './blocks-nav';

// Upstream's app/(app)/blocks: the layout's hero, the nav the hero's first button scrolls to and the
// "Browse all blocks" link beside it, then one viewer for each block. /blocks shows upstream's
// featured blocks and a link to more, /blocks/<category> the blocks of that category. Upstream's
// "Open in v0" button leads into another product, so the viewer has none. Upstream draws the
// viewers with its new-york-v4 components, so the body is drawn in that style.
// The description is upstream's with "Works with all React frameworks" made true for Angular. "on"
// stands for "with" so the line keeps upstream's width and wraps where upstream's does.
@Component({
  selector: 'docs-blocks-page',
  imports: [BlockViewer, BlocksNav, Button, HeroButton, PageFrame, PageNav, RouterLink, StyleNewYorkV4],
  host: { class: 'contents' },
  template: `
    <docs-page-frame
      heading="Building Blocks for the Web"
      description="Clean, modern building blocks. Copy and paste into your apps. Works on all Angular frameworks. Open Source. Free forever."
    />
    <div sitePageNav id="blocks">
      <docs-blocks-nav [active]="category() ?? ''" />
      <a siteHeroButton variant="secondary" size="sm" class="mr-7 hidden shadow-none lg:flex" routerLink="/blocks/sidebar">Browse all blocks</a>
    </div>
    <div docsStyleNewYorkV4 class="container-wrapper flex-1 section-soft md:py-12">
      <div class="container">
        <div class="flex flex-col gap-12 md:gap-24">
          @for (block of blocks(); track block.name) {
            <docs-block-viewer [block]="block" />
          } @empty {
            @if (category()) {
              <p class="py-12 text-center text-sm text-muted-foreground">There are no {{ heading() }} yet.</p>
            }
          }
          @if (!category()) {
            <div class="container-wrapper">
              <div class="container flex justify-center py-6">
                <a t0Button variant="outline" routerLink="/blocks/sidebar">Browse more blocks</a>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class BlocksPage {
  /** The `:category` route parameter, absent on /blocks. */
  readonly category = input<string>();

  protected readonly blocks = computed(() => {
    const category = this.category();
    return category === undefined ? featuredBlocks() : blocksIn(category);
  });
  protected readonly heading = computed(() => {
    const slug = this.category() ?? '';
    return `${findCategory(slug)?.name ?? slug} blocks`;
  });
}
