import { Component } from '@angular/core';

@Component({
  selector: 'docs-scroll-fade-none-demo',
  template: `
    <div class="mx-auto flex max-w-xs min-w-0 flex-col gap-6">
      <div class="flex flex-col gap-3">
        <div class="overflow-hidden rounded-2xl border">
          <div role="region" aria-label="Items with the fade" class="h-48 scroll-fade no-scrollbar overflow-y-auto">
            <div class="flex flex-col gap-1.5 p-1.5">
              @for (item of items; track item) {
                <div class="rounded-lg bg-muted px-3 py-2.5 text-sm">{{ item }}</div>
              }
            </div>
          </div>
        </div>
        <p class="text-center font-mono text-xs text-muted-foreground">scroll-fade</p>
      </div>
      <div class="flex flex-col gap-3">
        <div class="overflow-hidden rounded-2xl border">
          <div role="region" aria-label="Items without a fade" class="h-48 scroll-fade no-scrollbar overflow-y-auto scroll-fade-none">
            <div class="flex flex-col gap-1.5 p-1.5">
              @for (item of items; track item) {
                <div class="rounded-lg bg-muted px-3 py-2.5 text-sm">{{ item }}</div>
              }
            </div>
          </div>
        </div>
        <p class="text-center font-mono text-xs text-muted-foreground">scroll-fade scroll-fade-none</p>
      </div>
    </div>
  `,
})
export class ScrollFadeNoneDemo {
  protected readonly items = Array.from({ length: 8 }, (_, index) => 'Item ' + (index + 1));
}
