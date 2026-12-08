import { DOCUMENT } from '@angular/common';
import { DestroyRef, Directive, ElementRef, effect, inject, input } from '@angular/core';

// Draws HTML as siblings of its `<ng-container>`, with no element around them. The typeset styles
// and upstream's own rules select by child and by neighbour (`.typeset > :first-child`, `h3 + *`,
// `.steps > h3 + p`), so a paragraph has to be the direct child of the element upstream has it in.
//
// The HTML is what the content pipeline compiled at build time from the markdown of this repo, so
// no reader's input is in it. Never bind anything else to it.
@Directive({ selector: 'ng-container[docsProse]' })
export class Prose {
  readonly html = input.required<string>({ alias: 'docsProse' });

  constructor() {
    const anchor = inject<ElementRef<Comment>>(ElementRef).nativeElement;
    const document = inject(DOCUMENT);
    let drawn: ChildNode[] = [];
    const clear = () => {
      for (const node of drawn) node.remove();
      drawn = [];
    };
    effect(() => {
      clear();
      const template = document.createElement('template');
      template.innerHTML = this.html();
      drawn = [...template.content.childNodes];
      anchor.before(...drawn);
    });
    inject(DestroyRef).onDestroy(clear);
  }
}
