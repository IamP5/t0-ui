import { Location } from '@angular/common';
import { Directive, ElementRef, effect, inject, input } from '@angular/core';

/** The bare route that draws one block with no site chrome around it. */
export const viewPath = (name: string) => `/view/${encodeURIComponent(name)}`;

// A frame that shows one block at its bare route. A bound `src` needs Angular's DomSanitizer, which
// puts 7 kB of HTML sanitizer in the initial bundle, so this writes the address itself. The address
// is this app's own `/view/` route and the name is escaped into one path segment.
@Directive({ selector: 'iframe[docsBlockFrame]', exportAs: 'docsBlockFrame' })
export class BlockFrame {
  /** The registry name of the block. */
  readonly name = input.required<string>({ alias: 'docsBlockFrame' });
  /** Whether the page shows this frame. One that it hides holds no block, because `loading="lazy"` may still load it. */
  readonly shown = input.required<boolean>();

  readonly #frame = inject<ElementRef<HTMLIFrameElement>>(ElementRef).nativeElement;
  readonly #location = inject(Location);

  constructor() {
    effect(() => {
      if (this.shown()) this.reload();
      else this.#frame.removeAttribute('src');
    });
  }

  /** Loads the block again, as it is when the page first shows it. */
  reload(): void {
    this.#frame.src = this.#location.prepareExternalUrl(viewPath(this.name()));
  }
}
