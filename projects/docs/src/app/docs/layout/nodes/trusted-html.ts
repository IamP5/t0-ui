import { Directive, ElementRef, effect, inject, input } from '@angular/core';

// Writes HTML that the content pipeline compiled at build time from the markdown of this repo, so
// no reader's input is in it. An `[innerHTML]` binding would drop the heading ids that the table
// of contents links to, and would put Angular's HTML sanitizer, 9 kB, in the initial bundle.
// Never bind anything else to it.
@Directive({ selector: '[docsTrustedHtml]' })
export class TrustedHtml {
  readonly html = input.required<string>({ alias: 'docsTrustedHtml' });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect(() => {
      element.innerHTML = this.html();
    });
  }
}
