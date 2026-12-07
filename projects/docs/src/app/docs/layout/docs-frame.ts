import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// One docs page: the article column and the right rail. `[docsRail]` content goes in the rail.
// The parity regions find both by this structure, so the host and the rail are plain divs.
@Component({
  selector: 'div[docsFrame]',
  host: {
    'data-slot': 'docs',
    class: 'flex scroll-mt-24 items-stretch pb-8 text-[1.05rem] sm:text-[15px] xl:w-full',
  },
  template: `
    <div class="flex min-w-0 flex-1 flex-col">
      <div class="h-(--top-spacing) shrink-0"></div>
      <div class="mx-auto flex w-full max-w-160 min-w-0 flex-1 flex-col gap-6 px-4 py-6 text-foreground md:px-0 lg:py-8 dark:text-foreground">
        <ng-content />
      </div>
    </div>
    <div
      class="sticky top-[calc(var(--header-height)+1px)] z-30 ml-auto hidden h-[90svh] w-(--sidebar-width) flex-col gap-4 overflow-hidden overscroll-none pb-8 xl:flex"
    >
      <div class="h-(--top-spacing) shrink-0"></div>
      <ng-content select="[docsRail]" />
    </div>
  `,
})
export class DocsFrame {}

// The frame around a page that draws its own content, until the content pipeline serves it.
@Component({
  selector: 'docs-outlet-frame',
  imports: [DocsFrame, RouterOutlet],
  host: { class: 'contents' },
  template: `<div docsFrame><router-outlet /></div>`,
})
export class DocsOutletFrame {}
