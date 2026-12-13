import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@/components/ui/button/button';
import { SiteIcon, tablerArrowLeft, tablerArrowRight } from '../../site/icons';
import { CHROME_BUTTON } from '../../site/config';
import type { DocLink } from '../content/types';

// The title, the previous and next icon buttons, and the description. Content of the element goes
// in the Copy Page slot, which shows from sm up.
@Component({
  selector: 'div[docsTitleBlock]',
  imports: [Button, RouterLink, SiteIcon],
  host: { class: 'flex flex-col gap-2' },
  template: `
    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-4 md:items-start">
        <h1 class="scroll-m-24 text-3xl font-semibold tracking-tight sm:text-3xl">{{ title() }}</h1>
        <div class="docs-nav flex items-center gap-2">
          <div class="hidden sm:block"><ng-content /></div>
          <div class="ml-auto flex gap-2">
            @if (previous(); as link) {
              <a
                t0Button
                variant="secondary"
                size="icon"
                [routerLink]="link.url"
                aria-label="Previous page"
                [class]="['extend-touch-target size-8 shadow-none md:size-7', chrome]"
              >
                <svg [siteIcon]="arrowLeft" />
              </a>
            } @else if (first()) {
              <!-- Upstream's pages before this one are not on this site. The disabled arrow says so and keeps upstream's row. -->
              <button
                t0Button
                variant="secondary"
                size="icon"
                disabled
                aria-label="Previous page"
                [class]="['extend-touch-target size-8 shadow-none md:size-7', chrome]"
              >
                <svg [siteIcon]="arrowLeft" />
              </button>
            }
            @if (next(); as link) {
              <a
                t0Button
                variant="secondary"
                size="icon"
                [routerLink]="link.url"
                aria-label="Next page"
                [class]="['extend-touch-target size-8 shadow-none md:size-7', chrome]"
              >
                <svg [siteIcon]="arrowRight" />
              </a>
            }
          </div>
        </div>
      </div>
      @if (description(); as text) {
        <p class="text-[1.05rem] text-muted-foreground sm:text-base sm:text-balance md:max-w-[80%]">{{ text }}</p>
      }
    </div>
  `,
})
export class DocsTitleBlock {
  readonly title = input.required<string>();
  readonly description = input('');
  readonly previous = input<DocLink | null>(null);
  readonly next = input<DocLink | null>(null);
  /** The first page of the docs, which shows its previous arrow disabled. */
  readonly first = input(false);

  protected readonly arrowLeft = tablerArrowLeft;
  protected readonly arrowRight = tablerArrowRight;
  protected readonly chrome = CHROME_BUTTON;
}
