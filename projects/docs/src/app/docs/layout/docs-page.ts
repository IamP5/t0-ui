import { DOCUMENT, ViewportScroller } from '@angular/common';
import { Component, DestroyRef, afterRenderEffect, computed, inject, input, resource, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Button } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';
import type { DocPages } from '../content';
import type { DocLink, DocPage as DocPageData, DocSection } from '../content/types';
import { CopyPage } from '../copy-page/copy-page';
import { lazy } from '../../shell/lazy';
import { DocsFrame } from './docs-frame';
import { DocsPager } from './docs-pager';
import { DocsTitleBlock } from './docs-title-block';
import { DocsToc } from './docs-toc';
import { DocNodes } from './nodes/doc-nodes';

/** What a docs route shows: a written page, a page meta.json plans that has no file yet, nothing at this path, or a page whose data did not load. */
export type DocView =
  | { readonly kind: 'page'; readonly page: DocPageData }
  | { readonly kind: 'planned'; readonly link: DocLink }
  | { readonly kind: 'missing'; readonly path: string }
  | { readonly kind: 'failed' };

/** A spec passes `content` to resolve against a tree and pages of its own instead of the generated ones. */
export async function resolveDocView(slug: string, content?: { tree: readonly DocSection[]; pages: DocPages }): Promise<DocView> {
  const { findDocLink, loadDocPage } = await lazy(() => import('../content'));
  const page = await lazy(() => loadDocPage(slug, content?.pages));
  if (page) return { kind: 'page', page };
  const link = findDocLink(slug, content?.tree);
  return link ? { kind: 'planned', link } : { kind: 'missing', path: slug === 'index' ? '/docs' : `/docs/${slug}` };
}

// One docs page in its frame: upstream's app/(app)/docs/[[...slug]]/page.tsx.
@Component({
  selector: 'docs-article',
  imports: [Button, CopyPage, DocNodes, DocsFrame, DocsPager, DocsTitleBlock, DocsToc, RouterLink],
  host: { class: 'contents' },
  template: `
    <div docsFrame>
      @let view = this.view();
      @switch (view.kind) {
        @case ('page') {
          <!-- Upstream's pages before /docs are AI Elements, which this site does not have, so /docs is the first page. -->
          @let first = view.page.slug === 'index';
          @let previous = first ? null : view.page.previous;
          <div
            docsTitleBlock
            [title]="view.page.title"
            [description]="view.page.description"
            [previous]="previous"
            [first]="first"
            [next]="view.page.next"
          >
            <docs-copy-page [markdown]="view.page.markdown" />
          </div>
          <div class="typeset w-full flex-1 pb-16 *:data-[slot=alert]:first:mt-0 sm:pb-0" [docsNodes]="view.page.nodes">
            @if (view.page.slug.startsWith('components/')) {
              <!-- Upstream's DocsBaseSwitcher. It lists Base UI, React Aria and Radix UI, and this site has the one base. -->
              <div class="not-typeset mb-4 inline-flex w-full items-center gap-6">
                <a t0Button variant="link" [routerLink]="view.page.url" data-active="true" aria-current="page" [class]="base">UI SDK</a>
              </div>
            }
          </div>
          <nav docsPager [previous]="previous" [next]="view.page.next"></nav>
        }
        @case ('planned') {
          <div docsTitleBlock [title]="view.link.title" description="This page is not written yet."></div>
          <div class="typeset w-full flex-1 pb-16 sm:pb-0">
            <p>The page is planned, so the sidebar lists it. Its content has not been written.</p>
          </div>
        }
        @case ('missing') {
          <div docsTitleBlock [title]="'Page not found'" [description]="'No docs page is at ' + view.path + '.'"></div>
          <div class="typeset w-full flex-1 pb-16 sm:pb-0">
            <p>
              Pick a page from the sidebar, or start with
              <a
                t0Button
                variant="link"
                routerLink="/docs/installation"
                aria-label="Read the installation guide"
                class="inline h-auto rounded-none border-0 p-0 text-[length:inherit] leading-[inherit] select-auto"
                >Installation</a
              >.
            </p>
          </div>
        }
        @case ('failed') {
          <div docsTitleBlock [title]="'This page did not load'" description="Reload the page to try again."></div>
        }
      }
      @if (headings(); as headings) {
        <div docsRail class="flex scroll-fade scrollbar-none flex-col gap-8 overflow-y-auto px-8">
          <nav [docsToc]="headings"></nav>
        </div>
      }
    </div>
  `,
})
export class DocsArticle {
  readonly view = input.required<DocView>();

  // Upstream's link is a plain anchor. The first line undoes the button box so the registry part reads as text.
  protected readonly base = cn(
    'h-auto rounded-none border-0 px-0 select-auto hover:no-underline',
    'relative inline-flex items-center justify-center gap-1 pt-1 pb-0.5 text-base font-medium text-muted-foreground transition-colors after:absolute after:inset-x-0 after:bottom-[-4px] after:h-0.5 after:bg-foreground after:opacity-0 after:transition-opacity hover:text-foreground data-[active=true]:text-foreground data-[active=true]:after:opacity-100',
  );

  /** The rail shows the table of contents only for a page that has headings. */
  protected readonly headings = computed(() => {
    const view = this.view();
    return view.kind === 'page' && view.page.headings.length ? view.page.headings : undefined;
  });
}

// The route of every page the content pipeline serves, and of every path under /docs that it does not.
@Component({
  selector: 'docs-doc-page',
  imports: [DocsArticle, DocsFrame],
  host: { class: 'contents' },
  template: `
    @if (view(); as view) {
      <docs-article [view]="view" />
    } @else {
      <div docsFrame></div>
    }
  `,
})
export class DocsPage {
  readonly #route = inject(ActivatedRoute);
  readonly #segments = toSignal(this.#route.url, { requireSync: true });
  readonly #fragment = toSignal(this.#route.fragment);
  readonly #resolved = resource({
    params: () => this.#segments().map((segment) => segment.path).join('/') || 'index',
    loader: ({ params }) => resolveDocView(params),
  });

  protected readonly view = computed((): DocView | undefined => {
    if (this.#resolved.error()) return { kind: 'failed' };
    return this.#resolved.hasValue() ? this.#resolved.value() : undefined;
  });

  constructor() {
    const scroller = inject(ViewportScroller);
    const document = inject(DOCUMENT);
    // Upstream's CSS keeps a heading clear of the sticky header: scroll-padding-top on the page and the
    // typeset's scroll-margin on the heading. The router's scroller reads neither, so it gets the sum.
    scroller.setOffset(() => {
      const fragment = untracked(this.#fragment);
      const heading = fragment ? document.getElementById(fragment) : null;
      const margin = heading ? parseFloat(getComputedStyle(heading).scrollMarginTop) || 0 : 0;
      return [0, (document.querySelector('header')?.getBoundingClientRect().height ?? 0) + margin];
    });
    inject(DestroyRef).onDestroy(() => scroller.setOffset([0, 0]));
    // The router scrolls to a fragment before the page has loaded, so scroll again once its headings are in the document.
    afterRenderEffect(() => {
      if (this.view()?.kind !== 'page') return;
      const fragment = untracked(this.#fragment);
      if (fragment) scroller.scrollToAnchor(fragment);
    });
  }
}
