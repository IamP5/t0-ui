import { Component } from '@angular/core';

@Component({
  selector: 'docs-scroll-fade-overflow-demo',
  template: `
    <div class="mx-auto w-full max-w-xs overflow-hidden rounded-2xl border">
      <div role="region" aria-label="Three items" class="scroll-fade no-scrollbar overflow-y-auto">
        <div class="flex flex-col gap-1.5 p-1.5">
          @for (item of items; track item) {
            <div class="rounded-lg bg-muted px-3 py-2.5 text-sm">{{ item }}</div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ScrollFadeOverflowDemo {
  protected readonly items = ['Item 1', 'Item 2', 'Item 3'];
}
