import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { docsTree } from '../content';
import type { DocLink } from '../content/types';

/** The pages upstream's lib/docs.ts lists in PAGES_NEW, by slug. */
export const PAGES_NEW: readonly string[] = ['components/trace', 'components/code-block'];

/** The pages of upstream's Components section. A page that is not here is a component of t0's own. */
const UPSTREAM_PAGES: ReadonlySet<string> = new Set(
  `
    accordion alert alert-dialog aspect-ratio attachment avatar badge breadcrumb bubble button button-group
    calendar card carousel chart checkbox code-block collapsible combobox command context-menu data-table
    date-picker dialog direction drawer dropdown-menu empty field hover-card input input-group input-otp item
    kbd label marker menubar message message-scroller native-select navigation-menu pagination popover progress
    questionnaire radio-group resizable scroll-area select separator sheet sidebar skeleton slider spinner
    switch table tabs textarea toast toggle toggle-group tooltip trace typography
  `
    .trim()
    .split(/\s+/),
);

/** Whether shadcn/ui has a component page of this name. */
export function isUpstreamPage(page: DocLink): boolean {
  return UPSTREAM_PAGES.has(page.slug.replace('components/', ''));
}

/** Every page of the Components section of the sidebar, in its order, without the section's own index page. */
export function componentPages(): readonly DocLink[] {
  const section = docsTree.find((candidate) => candidate.id === 'components');
  return section?.pages.filter((page) => page.slug !== 'components') ?? [];
}

// Upstream's ComponentsList: a link to every component page, read from the page tree, so a new
// component in meta.json shows here with no edit. The components of t0's own follow upstream's under
// a heading, so upstream's keep the places they have on ui.shadcn.com, which `pnpm parity` compares.
// `new` lists only the pages of PAGES_NEW, and `all` marks those pages with a dot.
@Component({
  selector: 'div[docsComponentsList]',
  imports: [RouterLink],
  host: {
    'data-not-typeset': '',
    class: 'mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-x-8 lg:gap-x-16 lg:gap-y-6 xl:gap-x-20',
    '[hidden]': '!pages().length',
  },
  template: `
    @for (group of groups(); track $index) {
      @if ($index) {
        <h2 class="col-span-full mt-4 text-lg font-medium text-muted-foreground md:text-base">Only in t0</h2>
      }
      @for (page of group; track page.slug) {
        <a [routerLink]="page.url" class="inline-flex items-center gap-2 text-lg font-medium underline-offset-4 hover:underline md:text-base">
          {{ page.title }}
          @if (variant() === 'all' && isNew(page)) {
            <span class="sr-only">New</span>
            <span aria-hidden="true" class="flex size-2 rounded-full bg-blue-500"></span>
          }
        </a>
      }
    }
  `,
})
export class ComponentsList {
  readonly variant = input<'all' | 'new'>('all');

  protected readonly pages = computed(() => {
    const pages = componentPages();
    return this.variant() === 'new' ? pages.filter((page) => this.isNew(page)) : pages;
  });

  // Upstream's pages, and t0's own when there are any.
  protected readonly groups = computed(() => {
    const own = this.pages().filter((page) => !isUpstreamPage(page));
    const upstream = this.pages().filter(isUpstreamPage);
    return own.length ? [upstream, own] : [upstream];
  });

  protected isNew(page: DocLink): boolean {
    return PAGES_NEW.includes(page.slug);
  }
}
