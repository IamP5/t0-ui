import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-button-lab',
  imports: [Button],
  template: `
    <div class="flex flex-col gap-4">
      @for (size of sizes; track size) {
        <div class="flex flex-wrap items-center gap-2">
          @for (variant of variants; track variant) {
            <button t0Button [variant]="variant" [size]="size">{{ variant }} {{ size }}</button>
          }
        </div>
      }
      <div class="flex flex-wrap items-center gap-2">
        @for (size of iconSizes; track size) {
          <button t0Button variant="outline" [size]="size" [attr.aria-label]="'Add, ' + size">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        }
        <a t0Button variant="link" href="/components/button">Link</a>
        <button t0Button disabled>Disabled</button>
        <button t0Button variant="secondary" pendingAnnouncement="Saving" (action)="$event.waitUntil(wait(1500))">
          <span data-show="idle">Save</span>
          <span data-show="pending">Saving…</span>
        </button>
      </div>
    </div>
  `,
})
export class ButtonLab {
  protected readonly variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
  protected readonly iconSizes = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const;

  protected wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
