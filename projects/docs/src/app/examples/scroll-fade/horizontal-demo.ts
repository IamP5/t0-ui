import { Component } from '@angular/core';

@Component({
  selector: 'docs-scroll-fade-horizontal-demo',
  template: `
    <div class="mx-auto w-full max-w-xs overflow-hidden rounded-2xl border">
      <div role="region" aria-label="Teams" class="scroll-fade-x no-scrollbar overflow-x-auto">
        <div class="flex w-max gap-1.5 p-1.5">
          @for (tag of tags; track tag) {
            <div class="shrink-0 rounded-lg bg-muted px-3 py-2.5 text-sm">{{ tag }}</div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ScrollFadeHorizontalDemo {
  protected readonly tags = [
    'Design',
    'Engineering',
    'Marketing',
    'Product',
    'Research',
    'Sales',
    'Support',
    'Operations',
    'Finance',
    'Legal',
    'People',
    'Security',
  ];
}
