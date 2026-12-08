import { Component } from '@angular/core';
import { PageNav } from '../../site/page-nav';
import { PageFrame } from '../page-frame';
import { BlockViewer } from './block-viewer';
import { BLOCKS } from './blocks';
import { BlocksNav } from './blocks-nav';

// Upstream's app/(app)/blocks: the hero, the nav the hero's first button scrolls to, and one viewer
// for each block. Upstream's two "Browse all blocks" links lead to its category pages, which this
// port does not have, so the nav row keeps the height the link gave it and nothing follows the list.
@Component({
  selector: 'docs-blocks-page',
  imports: [BlockViewer, BlocksNav, PageFrame, PageNav],
  host: { class: 'contents' },
  template: `
    <docs-page-frame
      heading="Building Blocks for the Web"
      description="Clean, modern building blocks. Copy and paste into your apps. Built for Angular on ui-sdk. The code is yours to keep."
    />
    <div sitePageNav id="blocks">
      <docs-blocks-nav class="lg:my-0.5" />
    </div>
    <div class="container-wrapper flex-1 section-soft md:py-12">
      <div class="container">
        <div class="flex flex-col gap-12 md:gap-24">
          @for (block of blocks; track block.name) {
            <docs-block-viewer [block]="block" />
          }
        </div>
      </div>
    </div>
  `,
})
export class BlocksPage {
  protected readonly blocks = BLOCKS;
}
