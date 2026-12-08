import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@/components/ui/button/button';
import { SiteIcon, tablerArrowLeft, tablerArrowRight } from '../../site/icons';
import { CHROME_BUTTON } from '../../site/config';
import type { DocLink } from '../content/types';

// The previous and next links under the page body, from sm up.
@Component({
  selector: 'nav[docsPager]',
  imports: [Button, RouterLink, SiteIcon],
  host: { 'aria-label': 'Previous and next page', class: 'hidden h-16 w-full items-center gap-2 px-4 sm:flex sm:px-0' },
  template: `
    @if (previous(); as link) {
      <a
        t0Button
        variant="secondary"
        size="sm"
        [routerLink]="link.url"
        [attr.aria-label]="'Previous: ' + link.title"
        [class]="[sm, 'shadow-none', chrome]"
      >
        <svg [siteIcon]="arrowLeft" /> {{ link.title }}
      </a>
    }
    @if (next(); as link) {
      <a
        t0Button
        variant="secondary"
        size="sm"
        [routerLink]="link.url"
        [attr.aria-label]="'Next: ' + link.title"
        [class]="[sm, 'ml-auto shadow-none', chrome]"
      >
        {{ link.title }} <svg [siteIcon]="arrowRight" />
      </a>
    }
  `,
})
export class DocsPager {
  readonly previous = input<DocLink | null>(null);
  readonly next = input<DocLink | null>(null);

  protected readonly arrowLeft = tablerArrowLeft;
  protected readonly arrowRight = tablerArrowRight;
  protected readonly chrome = CHROME_BUTTON;
  // Upstream's new-york-v4 `sm` size, which is taller and has larger text and icons than the registry's.
  protected readonly sm = "h-8 gap-1.5 px-2.5 text-sm [&_svg:not([class*='size-'])]:size-4";
}
