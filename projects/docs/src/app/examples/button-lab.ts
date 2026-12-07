import { Component } from '@angular/core';
import { LucideArrowRight, LucidePlus } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-button-lab',
  imports: [Button, LucideArrowRight, LucidePlus],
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
        @for (size of sizes; track size) {
          <button t0Button variant="outline" [size]="size"><svg lucidePlus data-icon="inline-start" /> Add {{ size }}</button>
          <button t0Button variant="outline" [size]="size">
            Next {{ size }} <svg lucideArrowRight data-icon="inline-end" class="rtl:rotate-180" />
          </button>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2">
        @for (size of iconSizes; track size) {
          <button t0Button variant="outline" [size]="size" [attr.aria-label]="'Add, ' + (size === 'icon' ? 'icon default' : size)">
            <svg lucidePlus />
          </button>
        }
        <a t0Button variant="link" href="/components/button">Anchor</a>
        <button t0Button disabled>Disabled</button>
        <button t0Button variant="outline" aria-invalid="true">Invalid</button>
        <button t0Button variant="ghost" aria-expanded="true">Expanded</button>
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
