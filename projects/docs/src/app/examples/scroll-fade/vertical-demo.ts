import { Component } from '@angular/core';

@Component({
  selector: 'docs-scroll-fade-vertical-demo',
  template: `
    <div class="mx-auto w-full max-w-xs overflow-hidden rounded-2xl border">
      <div role="region" aria-label="Twelve items" class="h-72 scroll-fade no-scrollbar overflow-y-auto">
        <div class="flex flex-col gap-1.5 p-1.5">
          @for (item of items; track item) {
            <div class="rounded-lg bg-muted px-3 py-2.5 text-sm">{{ item }}</div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ScrollFadeVerticalDemo {
  protected readonly items = Array.from({ length: 12 }, (_, index) => 'Item ' + (index + 1));
}
