import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { docsTree } from '../content';
import type { DocLink } from '../content/types';

/** The pages upstream's lib/docs.ts lists in PAGES_NEW, by slug. */
export const PAGES_NEW: readonly string[] = ['components/trace', 'components/code-block'];

/** Every page of the Components section of the sidebar, in its order, without the section's own index page. */
export function componentPages(): readonly DocLink[] {
  const section = docsTree.find((candidate) => candidate.id === 'components');
  return section?.pages.filter((page) => page.slug !== 'components') ?? [];
}

// Upstream's ComponentsList: a link to every component page, read from the page tree, so a new
// component in meta.json shows here with no edit. `new` lists only the pages of PAGES_NEW, and
// `all` marks those pages with a dot.
@Component({
  selector: 'div[docsComponentsList]',
  imports: [RouterLink],
  host: {
    'data-not-typeset': '',
    class: 'mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-x-8 lg:gap-x-16 lg:gap-y-6 xl:gap-x-20',
    '[hidden]': '!pages().length',
  },
  template: `
    @for (page of pages(); track page.slug) {
      <a [routerLink]="page.url" class="inline-flex items-center gap-2 text-lg font-medium underline-offset-4 hover:underline md:text-base">
        {{ page.title }}
        @if (variant() === 'all' && isNew(page)) {
          <span class="sr-only">New</span>
          <span aria-hidden="true" class="flex size-2 rounded-full bg-blue-500"></span>
        }
      </a>
    }
  `,
})
export class ComponentsList {
  readonly variant = input<'all' | 'new'>('all');

  protected readonly pages = computed(() => {
    const pages = componentPages();
    return this.variant() === 'new' ? pages.filter((page) => this.isNew(page)) : pages;
  });

  protected isNew(page: DocLink): boolean {
    return PAGES_NEW.includes(page.slug);
  }
}
