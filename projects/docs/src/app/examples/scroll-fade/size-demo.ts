import { Component } from '@angular/core';

@Component({
  selector: 'docs-scroll-fade-size-demo',
  template: `
    <div class="mx-auto flex w-full max-w-xs flex-col gap-6">
      <div class="flex flex-col gap-3">
        <div class="overflow-hidden rounded-2xl border">
          <div role="region" aria-label="Items with a small fade" class="h-48 scroll-fade no-scrollbar overflow-y-auto scroll-fade-4">
            <div class="flex flex-col gap-1.5 p-1.5">
              @for (item of items; track item) {
                <div class="rounded-lg bg-muted px-3 py-2.5 text-sm">{{ item }}</div>
              }
            </div>
          </div>
        </div>
        <p class="text-center font-mono text-xs text-muted-foreground">scroll-fade-4</p>
      </div>
      <div class="flex flex-col gap-3">
        <div class="overflow-hidden rounded-2xl border">
          <div role="region" aria-label="Items with a large fade" class="h-48 scroll-fade no-scrollbar overflow-y-auto scroll-fade-24">
            <div class="flex flex-col gap-1.5 p-1.5">
              @for (item of items; track item) {
                <div class="rounded-lg bg-muted px-3 py-2.5 text-sm">{{ item }}</div>
              }
            </div>
          </div>
        </div>
        <p class="text-center font-mono text-xs text-muted-foreground">scroll-fade-24</p>
      </div>
    </div>
  `,
})
export class ScrollFadeSizeDemo {
  protected readonly items = Array.from({ length: 8 }, (_, index) => 'Item ' + (index + 1));
}
